---
name: bug-and-brew-be-database
description: Use whenever creating or changing a Sequelize model, column, association, query, transaction, soft delete or schema migration in Bug and Brew BE. Covers the production MySQL rules - synchronize only creates missing tables so new columns need migration.service.ts, organization scoping, the DbService transaction caveat, soft delete, query performance and the small connection pool.
---

# Database rules — production MySQL, real payroll data

## 1. Models (`src/models/<name>.model.ts`)

Copy `src/models/aliased.model.ts`:

```ts
@Table({ tableName: 'aliased' })
export class Aliased extends Model<Aliased> {
  @AllowNull(false)
  @MaxLength(100)
  @Column
  aliased_name: string;

  @ForeignKey(() => Organization)
  @AllowNull(true)
  @Column
  organizationId: number;

  @MaxLength(1)
  @Column({ defaultValue: false })
  is_deleted: boolean; // only if the table uses soft delete

  @Default(Sequelize.literal('CURRENT_TIMESTAMP'))
  @Column({ type: 'TIMESTAMP' })
  createdAt: Date;

  @Default(Sequelize.literal('CURRENT_TIMESTAMP'))
  @Column({
    type: 'TIMESTAMP',
    defaultValue: Sequelize.literal(
      'CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP',
    ),
  })
  updatedAt: Date;

  @BelongsTo(() => Organization, { foreignKey: 'organizationId' })
  organization: Organization;
}
```

- Table names are snake_case. Columns follow the existing naming: mostly snake_case, with
  `organizationId`, `createdAt` and `updatedAt` in camelCase.
- Every tenant-owned table has `organizationId`, a foreign key to `Organization`.
- Add the model to `models: [...]` in `src/app.module.ts` **and** to
  `SequelizeModule.forFeature([...])` in each module that injects it.
- Money columns: follow the type the payroll tables already use. Don't switch an existing column's type.

## 2. Schema changes — the most dangerous thing you can do

`app.module.ts` uses `synchronize: true` **without** `alter`. That means:

- A **new table** is created automatically on startup from the model.
- A **new column on an existing table is NOT created.** Production will crash with
  `Unknown column` errors.

To add a column to an existing table:

1. Add it to the model.
2. Add an entry to the `migrations` array in `src/migrations/migration.service.ts`:
   ```ts
   {
     name: 'add_<column>_to_<table>',
     table: '<table_name>',
     column: '<column_name>',
     definition: 'TINYINT(1) NOT NULL DEFAULT 0', // must have a DEFAULT or allow NULL
   },
   ```
3. New columns on existing tables must be **nullable or have a DEFAULT**, because existing rows need a value.

**Never:**

- drop, rename or change the type of an existing column or table
- set `alter: true` or `force: true`, or call `sync({ force })`
- write `DELETE` or `UPDATE` without a `WHERE`, or one-off data fixes in app code
- change `SequelizeModule.forRoot` options or the pool settings

If a task needs a rename, a type change or a data backfill, **stop and ask**. That needs a
planned migration with a backup.

## 3. Queries

- **Scope by organization** in every new query: `where: { organizationId: user.organizationId, ... }`.
  That includes `findOne` by id for view, edit and delete.
- **Soft delete:** if the model has `is_deleted`, delete with an update that sets
  `{ is_deleted: true }` and filter `is_deleted: false` in every read. You can also pass
  `isSoftDelete = true` to the `DbService` methods. Only use `destroy` where the module already
  hard-deletes. Check whether the record is linked first, like `deleteAliased` checks interviews.
- Select only needed columns (`attributes: [...]` or `{ exclude: [...] }`). Never return
  password hashes, OTPs or tokens. Exclude them explicitly when you include `AuthUser`.
- `include` associations with `required: false` unless an inner join is intended.
  Paginated queries with `include` may need `subQuery: false`, as existing code shows.
- **No N+1 queries.** Don't call the DB inside a loop over rows. Fetch with `Op.in` once and map
  in memory, or use `include`.
- Use `Op` operators (`Op.in`, `Op.between`, `Op.or`, `Op.like` via `searchData`). Never build
  SQL by concatenating strings.
- Raw SQL only when unavoidable, and always with `replacements` or `bind`. Never interpolate
  user input into a query string.
- Date ranges: use `Op.between` with `moment` start and end of day or month. Be careful with
  `DATE` vs `TIMESTAMP` columns and time zones.
- Pagination: use `dbService.paginate` + `findAll(…, skip, pageSize)`. Never load a whole table
  to paginate in memory.

## 4. Transactions

Use a transaction whenever **more than one write** must succeed together, such as a parent plus
children, payroll runs, leave approval plus balance update, or a staff create with its details.

```ts
const transaction = await this.sequelize.transaction(); // @InjectConnection() private sequelize: Sequelize
try {
  const parent = await this.parentModel.create(data, { transaction });
  await this.childModel.bulkCreate(children, { transaction });
  await this.otherModel.update(values, { where: { id }, transaction });
  await transaction.commit();
  return HandleResponse(
    HttpStatus.CREATED,
    ResponseData.SUCCESS,
    msg,
    parent.id,
  );
} catch (error) {
  await transaction.rollback();
  Logger.error(`${Messages.FAILED_TO} create X`);
  throw error;
}
```

- **`dbService.update(model, values, where, transaction)` ignores the transaction.** It passes
  it as a third argument that Sequelize's `Model.update` doesn't read. Inside a transaction,
  call `this.model.update(values, { where, transaction })` directly.
- `dbService.create(model, data, transaction)` and `bulkCreate(model, data, transaction)` do
  pass it. `destroy(model, where, errorMessage, transaction)` takes it as the 4th argument.
- Every query inside the block, including reads used for validation, gets `{ transaction }`.
- `HandleResponse(…ERROR…)` throws. Inside `try` it lands in `catch`, which rolls back. Don't
  call `rollback()` twice, because `dbService.create` with `uniqueCheck` already rolls back.
- Keep transactions short. No email, S3 upload or external HTTP call inside a transaction.
  Do those after commit.
- The connection pool is small (`DB_POOL_MAX` defaults to 4). Avoid large `Promise.all` fan-outs
  of queries and long-running transactions. They block every other request.

## 5. Crons and bulk jobs

Crons exist in `app.service.ts`, `lead.service.ts`, `overtime/overtime-cron.service.ts` and
`staff-attendance.service.ts`.

- Don't change an existing cron's schedule or logic unless asked.
- New crons must be idempotent, so a rerun doesn't create duplicates. Process each organization
  separately, batch large sets, catch errors per item, and log a summary.
- Never run heavy work `EVERY_MINUTE`.

## Red flags

- A new model field on an existing table with no `migration.service.ts` entry
- `alter`, `force`, `DROP`, `RENAME`, `CHANGE COLUMN`
- `where: { id }` without `organizationId` on tenant data
- `dbService.update(..., transaction)` used inside a transaction
- A query in a `for` / `map` loop
- `` `SELECT ... ${value}` ``
- Returning `password`, `otp` or `token` columns

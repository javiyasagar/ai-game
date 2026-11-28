---
name: bug-and-brew-be-module-patterns
description: Use whenever adding or changing an endpoint, controller, service, DTO, module, response, message or enum in Bug and Brew BE (NestJS + Sequelize). Gives the exact existing shape copied from src/aliased so new code matches existing modules, keeps the frontend response contract, and uses HandleResponse, Messages, enums, DbService, guards and Swagger the same way.
---

# Bug and Brew BE module patterns — copy `src/aliased/`

Reference files. **Open them before writing code:**

| Layer           | File                                                                 |
| --------------- | -------------------------------------------------------------------- |
| Controller      | `src/aliased/aliased.controller.ts`                                  |
| Service         | `src/aliased/aliased.service.ts`                                     |
| DTOs            | `src/aliased/dto/aliased.dto.ts`, `src/libs/dto/listOfData.dto.ts`   |
| Module          | `src/aliased/aliased.module.ts`                                      |
| Model           | `src/models/aliased.model.ts`                                        |
| Frontend caller | `BUG_AND_BREW_FE/src/Api/AliasedApi.js` + `src/Pages/Aliased/index.jsx` |

## 1. New feature checklist

1. `src/<feature>/` with `<feature>.controller.ts`, `<feature>.service.ts`,
   `<feature>.module.ts` and `dto/<feature>.dto.ts`. Folder and file names are kebab-case.
2. Model in `src/models/<feature>.model.ts`. See the database skill.
3. Register the model in the `models: [...]` array of `SequelizeModule.forRoot` in
   `src/app.module.ts`, and the module in its `imports: [...]`.
4. Add `ModuleName.<FEATURE>` to `src/libs/utils/enums.ts`. Its value must match the
   `master_module.module_name` row used for permissions. **Ask the developer** to confirm that
   the row exists or will be created, because master modules are not seeded in code. The
   frontend `moduleName` value must match it too.
5. Add any new messages to the `Messages` enum and statuses or types to an enum in `enums.ts`.

## 2. Controller

```ts
@ApiTags(ModuleName.ALIASED)
@Controller('aliased')
export class AliasedController {
  constructor(private readonly aliasedService: AliasedService) {}

  @checkRoles(ModuleName.ALIASED)
  @UseGuards(JwtGuard, RolesGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'This API is to create a new aliased' })
  @Post('createAliased')
  async createAliased(
    @Body('user') user: UserDto,
    @Body() dto: AddAliasedDto,
  ): Promise<StatusRO> {
    return this.aliasedService.createAliased(user, dto);
  }

  @checkRoles(ModuleName.ALIASED)
  @UseGuards(JwtGuard, RolesGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'This api is for view aliased details.' })
  @Get('viewAliased/:id')
  @ApiParam({ example: 1, name: 'id', required: true })
  viewAliased(
    @Body('user') user: UserDto,
    @Param('id') id: number,
  ): Promise<StatusRO> {
    return this.aliasedService.viewAliased(user, id);
  }
}
```

Rules:

- **Thin controllers.** No logic, no DB calls, no try/catch. Just call one service method.
- Every protected route has all of these: `@checkRoles(ModuleName.X)`,
  `@UseGuards(JwtGuard, RolesGuard)`, `@ApiBearerAuth()`, `@ApiOperation({ summary })`.
  Don't copy the older pattern of `@UseGuards(JwtGuard)` without `RolesGuard`.
- The current user comes from `@Body('user') user: UserDto`, which `JwtStrategy` puts into the body.
  For `GET` and `DELETE` routes, pass `user` as well so the service can scope by organization.
- Route naming follows the existing style: camelCase verb + entity, such as `create<X>`,
  `listOf<X>`, `view<X>/:id`, `edit<X>`, `delete<X>/:id`, or a dropdown like `listOf<X>Dropdown`.
- **List and search endpoints are `POST`** with a `ListOfDataDto`-style body
  (`search`, `order`, `pageSize`, `pageNumber`, `condition`).
  Create is `POST`, edit is `PUT`, view is `GET /:id`, delete is `DELETE /:id`.
- `@HttpCode(HttpStatus.OK)` on `POST` routes, as existing ones have it.
- `@Param('id')` arrives as a **string** because `ValidationPipe` has no `transform`. Use
  `Number(id)` where the type matters.
- Public routes (login, forgot password) have no guards. Never remove guards from an existing route.

## 3. DTO

```ts
export class AddAliasedDto {
  @ApiProperty({ example: 'Karan Shah', type: 'string', required: true })
  @IsString()
  @IsNotEmpty()
  aliased_name: string;

  @ApiProperty({ example: 1, type: 'number', required: false })
  @IsNumber()
  @IsOptional()
  center_id?: number;
}
```

- Every field has `@ApiProperty` + validators. Use `@IsOptional()` for optional fields,
  `@IsEnum(MyEnum)` for enum fields, `@IsArray()` + `@ValidateNested({ each: true })` +
  `@Type(() => ItemDto)` for nested arrays.
- Field names match the DB column and the existing frontend payload, which is mostly snake_case.
- List endpoints reuse or extend `ListOfDataDto` (`class ListOfXDto extends ListOfDataDto`).
- **Never** accept `organizationId` from the body to decide which data a non-SuperAdmin user sees.
  Use `user.organizationId`.

## 4. Service

```ts
@Injectable()
export class AliasedService {
  constructor(
    private dbService: DbService,
    @InjectModel(Aliased) private aliasedModel: typeof Aliased,
  ) {}

  async createAliased(user: UserDto, dto: AddAliasedDto): Promise<StatusRO> {
    // duplicate check (scoped to the organization)
    const exists = await this.aliasedModel.findOne({
      where: {
        aliased_name: dto.aliased_name,
        organizationId: user.organizationId,
      },
    });
    if (exists) {
      Logger.log(`Aliased ${Messages.ALREADY_EXIST}`);
      return HandleResponse(
        HttpStatus.CONFLICT,
        ResponseData.ERROR,
        `Aliased ${Messages.ALREADY_EXIST}`,
      );
    }

    const created: Aliased = await this.dbService.create(this.aliasedModel, {
      ...dto,
      organizationId: user.organizationId,
    });
    Logger.log(`Aliased ${Messages.ADD_SUCCESS}`);
    return HandleResponse(
      HttpStatus.CREATED,
      ResponseData.SUCCESS,
      `Aliased ${Messages.ADD_SUCCESS}`,
      created.id,
    );
  }
}
```

**List with pagination** (copy `listOfAliased`):

```ts
const { selectionCriteria, order, search } = dto;
const condition = { ...(dto.condition ?? {}) };
const queryList = searchData(search, ['Aliased.aliased_name']);
if (queryList.length > 0) condition[Op.or] = queryList;
if (user?.organizationId) condition['organizationId'] = user.organizationId;

const paginatedData = await this.dbService.paginate(
  this.aliasedModel,
  dto,
  condition,
);
const rows = await this.dbService.findAll(
  this.aliasedModel,
  selectionCriteria || {
    exclude: ['organizationId', 'createdAt', 'updatedAt'],
  },
  condition,
  orderArrayFunction(order),
  undefined,
  { message: Messages.NOT_FOUND },
  undefined,
  paginatedData?.skip,
  paginatedData?.pageSize,
);
return HandleResponse(HttpStatus.OK, ResponseData.SUCCESS, undefined, {
  listOfAliased: rows,
  totalPages: paginatedData?.totalPages,
  totalRecordsCount: paginatedData?.totalRecordsCount,
  currentPage: paginatedData?.currentPage,
  numberOfRows: rows.length,
  limit: paginatedData?.limit,
});
```

The frontend reads `listOf<X>`, `totalPages`, `totalRecordsCount` and `numberOfRows`. Keep these keys.

**View, edit and delete by id must check organization ownership:**

```ts
const record = await this.dbService.findOne(
  this.aliasedModel,
  { id, organizationId: user.organizationId },
  undefined,
  { message: `Aliased ${Messages.NOT_FOUND}` }, // throws 404 when missing
);
```

Some older services look up by `id` only. **Don't copy that.** It lets one organization read or
change another's data.

### Response rules (the frontend contract)

| Operation                                  | Status                         | Notes                                  |
| ------------------------------------------ | ------------------------------ | -------------------------------------- |
| Create                                     | `HttpStatus.CREATED` (201)     | `data` = new id                        |
| List / view / dropdown                     | `HttpStatus.OK` (200)          |                                        |
| Edit                                       | `HttpStatus.ACCEPTED` (202)    |                                        |
| Delete                                     | `HttpStatus.OK` (200)          |                                        |
| Duplicate / linked / business rule failure | `HttpStatus.CONFLICT` (409)    | `ResponseData.ERROR`                   |
| Not found                                  | `HttpStatus.NOT_FOUND` (404)   | usually via `dbService` `errorMessage` |
| Bad input                                  | `HttpStatus.BAD_REQUEST` (400) |                                        |
| Forbidden                                  | `HttpStatus.FORBIDDEN` (403)   | `Messages.ACCESS_DENIED`               |

- The frontend's `checkStatusCodeSuccess` accepts only 200, 201 and 202. Success must use one of these.
- `HandleResponse(…, ResponseData.ERROR, …)` **throws**. Code after it does not run, and the
  global `AllExceptionFilter` formats the error. Write `return HandleResponse(...)` for clarity,
  as existing code does.
- Messages: build them from the `Messages` enum with the entity name prefix, such as
  `` `Holiday template ${Messages.ADD_SUCCESS}` ``. Add new reusable text to `Messages`, not inline.
- Log important outcomes with `Logger.log` / `Logger.error`, as existing services do.
  **Never log passwords, tokens, OTPs, or bank, PAN or Aadhaar numbers.**

## 5. Roles and organizations

- Role checks use the `Role` enum: `user.role === Role.SUPER_ADMIN`, never `'SuperAdmin'`.
- `RolesGuard` lets `SuperAdmin` and `Admin` through every module. Other roles need the module
  permission. Don't change the guard.
- SuperAdmin may work across organizations. Follow the pattern of the service you're in, such as
  `if (user.role !== Role.SUPER_ADMIN && user?.organizationId) condition.organizationId = user.organizationId`.
  For every other role, always scope by `user.organizationId`.
- Staff-level data, such as a staff member's own leave or attendance in the staff app, is
  scoped by `user.id` as well.

## 6. Enums, constants and helpers

- Search `src/libs/utils/enums.ts` and `src/libs/utils/message.ts` before adding anything.
  Never duplicate a value under a new name.
- Add new enum members at the end. **Never change an existing enum value**, because it is stored
  in the DB and used by the frontend.
- Reuse helpers: `searchData`, `orderArrayFunction`, `normalizeAlphaNumeric`, `fullName`,
  `parseTimeToMinutes`, `calculateShiftTimes`, `determineAttendanceStatus` and
  `calculateProratedLeave` in `src/libs/services/commonFunctions.ts`, plus
  `src/libs/utils/commonFunction.ts`, `src/libs/helper/mail.ts` and `multer.ts`.
- Module providers: list the feature service plus `DbService`, and import
  `SequelizeModule.forFeature([...models used])`, like `aliased.module.ts`.

## Red flags in a diff

- A route without `RolesGuard` / `@checkRoles`, or a `@Body() body: any`
- `return { ... }` or `res.json()` instead of `HandleResponse`
- `findOne({ where: { id } })` for view, edit or delete without `organizationId`
- A typed message like `'Record added'` instead of `Messages.X`
- `'SuperAdmin'`, `'Approved'` or `'Pending'` string literals
- A renamed or removed response key, route or DTO field
- Logic or DB calls inside a controller

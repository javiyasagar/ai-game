// Comprehensive Real-World Challenges Database for Bug & Brew
// Supports Intern, SDE 1, SDE 2, and SDE 3 across Python, JavaScript, Java, and C++

const CHALLENGES_DATABASE = {
  intern: {
    title: 'Software Engineering Intern',
    timeLimit: 210,
    baseCoins: 1000,
    difficultyLabel: 'Junior / Fundamentals',
    description: 'Diagnose syntax errors, basic logic traps, and simple function bugs assigned by senior mentors.',
    tasks: {
      python: [
        {
          id: 'TICK-101',
          title: 'User Cart Total Calculation Bug',
          severity: 'HIGH',
          reporter: 'Priya (QA Tester)',
          summary: 'Cart checkout totals are multiplying items instead of accumulating prices, causing $0 checkout bugs.',
          code: `def calculate_cart_total(items, discount_rate=0.0):\n    total = 0\n    for item in items:\n        # BUG: using multiplication instead of addition\n        total *= item["price"]\n    return round(total * (1 - discount_rate), 2)`,
          options: [
            { id: 'opt_1', code: `        total += item["price"]`, isCorrect: true, explanation: 'Change multiplication assignment (*=) to addition assignment (+=) so item prices accumulate properly.' },
            { id: 'opt_2', code: `        total = item["price"]`, isCorrect: false, explanation: 'Overwrites total with only the last item price.' },
            { id: 'opt_3', code: `        total += item["price"] * 0`, isCorrect: false, explanation: 'Always results in 0 total.' }
          ],
          tests: [{ name: 'test_cart_price_summation', passed: true }, { name: 'test_discount_calculation', passed: true }]
        },
        {
          id: 'TICK-102',
          title: 'Mutable Default Argument List Poisoning',
          severity: 'CRITICAL',
          reporter: 'Marcus (Project Manager)',
          summary: 'Newly created user sessions share the exact same permissions list in memory across different tenants.',
          code: `def create_user_profile(username, permissions=[]):\n    # BUG: mutable default list shared across all calls\n    permissions.append("user:read")\n    return {"username": username, "permissions": permissions}`,
          options: [
            { id: 'opt_1', code: `def create_user_profile(username, permissions=None):\n    if permissions is None:\n        permissions = []\n    permissions.append("user:read")`, isCorrect: true, explanation: 'Use None as default sentinel and instantiate a fresh list per call to prevent shared mutable state.' },
            { id: 'opt_2', code: `def create_user_profile(username, permissions=()):\n    permissions.append("user:read")`, isCorrect: false, explanation: 'Tuples are immutable.' },
            { id: 'opt_3', code: `    permissions.clear()`, isCorrect: false, explanation: 'Clears list globally for all callers.' }
          ],
          tests: [{ name: 'test_tenant_isolation', passed: true }, { name: 'test_default_permissions', passed: true }]
        },
        {
          id: 'TICK-103',
          title: 'KeyError on Missing Optional Profile Avatar Field',
          severity: 'MEDIUM',
          reporter: 'Alex (Frontend Dev)',
          summary: 'Accessing profile["avatar_url"] crashes with KeyError when users register without uploading an avatar.',
          code: `def get_user_avatar(profile):\n    # BUG: direct dictionary subscript throws KeyError if key is missing\n    return profile["avatar_url"]`,
          options: [
            { id: 'opt_1', code: `    return profile.get("avatar_url", "/static/default_avatar.png")`, isCorrect: true, explanation: 'Use dict.get() with fallback default URL to avoid crashing on missing keys.' },
            { id: 'opt_2', code: `    return profile["avatar_url"] or None`, isCorrect: false, explanation: 'Still throws KeyError before OR can evaluate.' },
            { id: 'opt_3', code: `    return str(profile)`, isCorrect: false, explanation: 'Returns raw dict string representation.' }
          ],
          tests: [{ name: 'test_missing_avatar_fallback', passed: true }, { name: 'test_existing_avatar_intact', passed: true }]
        },
        {
          id: 'TICK-104',
          title: 'Off-By-One Slice in Pagination Generator',
          severity: 'HIGH',
          reporter: 'Priya (QA Tester)',
          summary: 'Page size of 10 items only returns 9 items because upper slice boundary was computed as start + page_size - 1.',
          code: `def paginate_records(records, page, page_size=10):\n    start = page * page_size\n    # BUG: Python slices are exclusive at end, -1 drops the last item\n    end = start + page_size - 1\n    return records[start:end]`,
          options: [
            { id: 'opt_1', code: `    end = start + page_size\n    return records[start:end]`, isCorrect: true, explanation: 'Python slice end index is non-inclusive; slice [start:start+page_size] returns exactly page_size items.' },
            { id: 'opt_2', code: `    return records[start:]`, isCorrect: false, explanation: 'Returns all remaining records without page limit.' },
            { id: 'opt_3', code: `    return records[:page_size]`, isCorrect: false, explanation: 'Always returns the first page.' }
          ],
          tests: [{ name: 'test_exact_10_items_returned', passed: true }]
        }
      ],
      javascript: [
        {
          id: 'TICK-101',
          title: 'String Type Coercion in Order Total',
          severity: 'HIGH',
          reporter: 'Priya (QA Tester)',
          summary: 'Delivery fee and subtotal are concatenating strings ("150" + "20" = "$15020") instead of adding mathematically.',
          code: `function computeFinalBill(subtotal, deliveryFee) {\n  // BUG: subtotal and deliveryFee are strings from query params\n  const total = subtotal + deliveryFee;\n  return total;\n}`,
          options: [
            { id: 'opt_1', code: `  const total = Number(subtotal) + Number(deliveryFee);`, isCorrect: true, explanation: 'Cast inputs to Numbers using Number() before binary addition.' },
            { id: 'opt_2', code: `  const total = subtotal.concat(deliveryFee);`, isCorrect: false, explanation: 'Still string concatenation.' },
            { id: 'opt_3', code: `  const total = subtotal - (-deliveryFee);`, isCorrect: false, explanation: 'Fragile trick that fails on NaN.' }
          ],
          tests: [{ name: 'test_string_addition_math', passed: true }]
        },
        {
          id: 'TICK-102',
          title: 'Uncaught Promise Rejection in Auth Token Check',
          severity: 'CRITICAL',
          reporter: 'Dave (Senior Architect)',
          summary: 'Missing await in async token validation causes server crash on expired JWTs.',
          code: `async function verifySessionToken(token) {\n  // BUG: missing await on async verify promise\n  const decoded = jwtService.verify(token);\n  return decoded.userId;\n}`,
          options: [
            { id: 'opt_1', code: `  const decoded = await jwtService.verify(token);`, isCorrect: true, explanation: 'Awaiting the promise properly resolves the payload before property access.' },
            { id: 'opt_2', code: `  const decoded = jwtService.verify(token).then();`, isCorrect: false, explanation: 'Missing handler callback.' },
            { id: 'opt_3', code: `  const decoded = sync(jwtService.verify(token));`, isCorrect: false, explanation: 'sync() does not exist in JavaScript runtime.' }
          ],
          tests: [{ name: 'test_valid_token_resolution', passed: true }]
        },
        {
          id: 'TICK-103',
          title: 'Shallow Object Reference Mutating Original Configuration',
          severity: 'HIGH',
          reporter: 'Marcus (Project Manager)',
          summary: 'Modifying tenant settings accidentally changes the global default settings template for all users.',
          code: `function applyTenantTheme(tenantCustom) {\n  // BUG: direct assignment copies reference, not values\n  const theme = DEFAULT_THEME;\n  theme.primaryColor = tenantCustom.color;\n  return theme;\n}`,
          options: [
            { id: 'opt_1', code: `  const theme = { ...DEFAULT_THEME, primaryColor: tenantCustom.color };`, isCorrect: true, explanation: 'Clone object using spread syntax ({ ...DEFAULT_THEME }) to avoid mutating the shared global constant.' },
            { id: 'opt_2', code: `  const theme = DEFAULT_THEME;`, isCorrect: false, explanation: 'Still mutates the original reference.' },
            { id: 'opt_3', code: `  delete DEFAULT_THEME.primaryColor;`, isCorrect: false, explanation: 'Destroys default theme property.' }
          ],
          tests: [{ name: 'test_default_theme_immutability', passed: true }]
        },
        {
          id: 'TICK-104',
          title: 'Array.filter Callback Missing Return Statement',
          severity: 'MEDIUM',
          reporter: 'Priya (QA Tester)',
          summary: 'Active users filter returns an empty array [] because block body was used without an explicit return statement.',
          code: `function getActiveUsers(users) {\n  // BUG: curly braces create block without return; evaluates to undefined\n  return users.filter(u => { u.status === 'ACTIVE' });\n}`,
          options: [
            { id: 'opt_1', code: `  return users.filter(u => u.status === 'ACTIVE');`, isCorrect: true, explanation: 'Use concise arrow body (u => u.status === "ACTIVE") or add explicit return.' },
            { id: 'opt_2', code: `  return users.map(u => u.status === 'ACTIVE');`, isCorrect: false, explanation: 'map() returns booleans, not user objects.' },
            { id: 'opt_3', code: `  return users.forEach(u => u.status);`, isCorrect: false, explanation: 'forEach returns undefined.' }
          ],
          tests: [{ name: 'test_active_users_filtered', passed: true }]
        }
      ],
      java: [
        {
          id: 'TICK-101',
          title: 'NullPointerException on User Roles Retrieval',
          severity: 'HIGH',
          reporter: 'Priya (QA Tester)',
          summary: 'Calling .contains() directly on uninitialized roles List throws NPE for new onboarding signups.',
          code: `public boolean hasAdminPrivileges(User user) {\n    // BUG: user.getRoles() returns null for guest accounts\n    return user.getRoles().contains("ROLE_ADMIN");\n}`,
          options: [
            { id: 'opt_1', code: `    List<String> roles = user.getRoles();\n    return roles != null && roles.contains("ROLE_ADMIN");`, isCorrect: true, explanation: 'Perform null-check before invoking .contains() on collection reference.' },
            { id: 'opt_2', code: `    return user.getRoles().size() > 0;`, isCorrect: false, explanation: 'Calling .size() on null still throws NullPointerException.' },
            { id: 'opt_3', code: `    return user.getRoles() == "ROLE_ADMIN";`, isCorrect: false, explanation: 'Type mismatch.' }
          ],
          tests: [{ name: 'test_null_roles_safe', passed: true }]
        },
        {
          id: 'TICK-102',
          title: 'String Comparison Reference Equality Trap',
          severity: 'MEDIUM',
          reporter: 'Marcus (Project Manager)',
          summary: 'Two factor OTP check fails intermittently because strings are compared with == instead of .equals().',
          code: `public boolean validateOtp(String submitted, String expected) {\n    // BUG: reference equality checks memory address, not string content\n    return submitted == expected;\n}`,
          options: [
            { id: 'opt_1', code: `    return submitted != null && submitted.equals(expected);`, isCorrect: true, explanation: 'Use .equals() for content equality check in Java and guard against null.' },
            { id: 'opt_2', code: `    return submitted.compareTo(expected) != 0;`, isCorrect: false, explanation: 'Inverted comparison logic.' },
            { id: 'opt_3', code: `    return submitted.hashCode() == expected.hashCode();`, isCorrect: false, explanation: 'Hash collisions possible.' }
          ],
          tests: [{ name: 'test_string_equality_content', passed: true }]
        },
        {
          id: 'TICK-103',
          title: 'Integer Overflow on Millisecond Timestamp Calculation',
          severity: 'HIGH',
          reporter: 'Dave (Senior Architect)',
          summary: 'Calculating 30 days in milliseconds (30 * 24 * 60 * 60 * 1000) overflows 32-bit int into negative number.',
          code: `public long getThirtyDayExpiryMillis() {\n    // BUG: 32-bit int arithmetic overflows before widening to long\n    long millis = 30 * 24 * 60 * 60 * 1000;\n    return System.currentTimeMillis() + millis;\n}`,
          options: [
            { id: 'opt_1', code: `    long millis = 30L * 24 * 60 * 60 * 1000L;\n    return System.currentTimeMillis() + millis;`, isCorrect: true, explanation: 'Use 30L / 1000L long literals to force 64-bit integer arithmetic.' },
            { id: 'opt_2', code: `    int millis = (int)(30 * 24 * 60 * 60 * 1000);`, isCorrect: false, explanation: 'Still overflows 32-bit int boundary.' },
            { id: 'opt_3', code: `    return 0L;`, isCorrect: false, explanation: 'Returns zero expiry.' }
          ],
          tests: [{ name: 'test_timestamp_positive_future', passed: true }]
        }
      ],
      cpp: [
        {
          id: 'TICK-101',
          title: 'Off-By-One Buffer Access in Log Formatter',
          severity: 'HIGH',
          reporter: 'Dave (Senior Architect)',
          summary: 'Loop index causes out-of-bounds array access on the terminating null character.',
          code: `void printPacketHeader(const char* packet, size_t length) {\n    // BUG: <= index accesses past end of buffer\n    for (size_t i = 0; i <= length; ++i) {\n        std::cout << packet[i];\n    }\n}`,
          options: [
            { id: 'opt_1', code: `    for (size_t i = 0; i < length; ++i) {`, isCorrect: true, explanation: 'Indices are 0-based up to length - 1. Loop condition must be i < length.' },
            { id: 'opt_2', code: `    for (size_t i = 1; i <= length; ++i) {`, isCorrect: false, explanation: 'Skips the 0th element.' },
            { id: 'opt_3', code: `    for (size_t i = 0; i < length - 1; ++i) {`, isCorrect: false, explanation: 'Drops the final character.' }
          ],
          tests: [{ name: 'test_buffer_bounds_safe', passed: true }]
        },
        {
          id: 'TICK-102',
          title: 'Uninitialized Pointer Dereference',
          severity: 'CRITICAL',
          reporter: 'Priya (QA Tester)',
          summary: 'Connection pointer is dereferenced before socket handshake completes.',
          code: `void sendHeartbeat(SocketConnection* conn) {\n    // BUG: missing null pointer check before member access\n    conn->pingServer();\n}`,
          options: [
            { id: 'opt_1', code: `    if (conn != nullptr) {\n        conn->pingServer();\n    }`, isCorrect: true, explanation: 'Verify conn != nullptr before invoking member method.' },
            { id: 'opt_2', code: `    delete conn;\n    conn->pingServer();`, isCorrect: false, explanation: 'Use-after-free.' },
            { id: 'opt_3', code: `    conn = new SocketConnection();`, isCorrect: false, explanation: 'Dangling leak.' }
          ],
          tests: [{ name: 'test_null_pointer_safe', passed: true }]
        },
        {
          id: 'TICK-103',
          title: 'Pass By Value Causing Unnecessary Deep Copy',
          severity: 'MEDIUM',
          reporter: 'Alex (Senior Dev)',
          summary: 'Passing large std::vector<UserRecord> by value triggers high CPU overhead on every search query.',
          code: `bool findUser(std::vector<UserRecord> users, int id) {\n    // BUG: passes heavy vector by value, copying thousands of records\n    for (const auto& u : users) {\n        if (u.id == id) return true;\n    }\n    return false;\n}`,
          options: [
            { id: 'opt_1', code: `bool findUser(const std::vector<UserRecord>& users, int id) {`, isCorrect: true, explanation: 'Pass by const reference (const std::vector<UserRecord>&) to eliminate deep copying.' },
            { id: 'opt_2', code: `bool findUser(std::vector<UserRecord>* users, int id) {`, isCorrect: false, explanation: 'Raw pointer requires null checks.' },
            { id: 'opt_3', code: `bool findUser(std::vector<UserRecord>&& users, int id) {`, isCorrect: false, explanation: 'Rvalue reference steals caller vector.' }
          ],
          tests: [{ name: 'test_zero_copy_search', passed: true }]
        }
      ]
    }
  },

  sde1: {
    title: 'Software Development Engineer 1',
    timeLimit: 180,
    baseCoins: 2500,
    difficultyLabel: 'Junior-Mid / API & Algorithms',
    description: 'Implement API endpoints, resolve data structure bottlenecks, and patch microservice regressions.',
    tasks: {
      python: [
        {
          id: 'TICK-201',
          title: 'Dictionary Mutation During Iteration in Cache Eviction',
          severity: 'CRITICAL',
          reporter: 'Dave (Senior Architect)',
          summary: 'RuntimeError: dictionary changed size during iteration crashes Redis proxy during background sweep.',
          code: `def sweep_expired_entries(cache_store, now_timestamp):\n    for key, item in cache_store.items():\n        # BUG: mutating dict while iterating directly over items\n        if item["expires_at"] < now_timestamp:\n            del cache_store[key]`,
          options: [
            { id: 'opt_1', code: `    expired_keys = [k for k, v in cache_store.items() if v["expires_at"] < now_timestamp]\n    for k in expired_keys:\n        del cache_store[k]`, isCorrect: true, explanation: 'Collect expired keys into a list snapshot before deleting from the dictionary.' },
            { id: 'opt_2', code: `    for key in cache_store:\n        del cache_store[key]`, isCorrect: false, explanation: 'Still mutates during iteration.' },
            { id: 'opt_3', code: `    cache_store.clear()`, isCorrect: false, explanation: 'Wipes valid entries.' }
          ],
          tests: [{ name: 'test_no_concurrent_modification', passed: true }]
        },
        {
          id: 'TICK-202',
          title: 'FastAPI Password Hash Field Leak in Response DTO',
          severity: 'BLOCKER',
          reporter: 'Marcus (Project Manager)',
          summary: 'User profile endpoint inadvertently serializes bcrypt hash string in public JSON response.',
          code: `from pydantic import BaseModel\n\nclass UserOut(BaseModel):\n    id: int\n    username: str\n    email: str\n    password_hash: str # BUG: sensitive hash exposed to public API`,
          options: [
            { id: 'opt_1', code: `class UserOut(BaseModel):\n    id: int\n    username: str\n    email: str\n    # password_hash excluded from response schema`, isCorrect: true, explanation: 'Remove sensitive security fields from public outgoing Pydantic response models.' },
            { id: 'opt_2', code: `    password_hash: str = "******"`, isCorrect: false, explanation: 'Still exposes masked field structure.' },
            { id: 'opt_3', code: `    password_hash: bytes`, isCorrect: false, explanation: 'Fails JSON serialization.' }
          ],
          tests: [{ name: 'test_schema_excludes_hash', passed: true }]
        },
        {
          id: 'TICK-203',
          title: 'Unhandled Async Exception in Celery Background Task',
          severity: 'HIGH',
          reporter: 'Priya (QA Tester)',
          summary: 'Background email dispatch fails silently when SMTP server drops connection, leaving orders in pending state.',
          code: `@celery_app.task(bind=True)\ndef send_order_confirmation(self, order_id):\n    # BUG: missing retry handling and try/except\n    smtp_client.send_mail(order_id)`,
          options: [
            { id: 'opt_1', code: `@celery_app.task(bind=True, max_retries=3, default_retry_delay=60)\ndef send_order_confirmation(self, order_id):\n    try:\n        smtp_client.send_mail(order_id)\n    except SMTPException as exc:\n        raise self.retry(exc=exc)`, isCorrect: true, explanation: 'Wrap in try/except and invoke self.retry() with exponential backoff on transient network failures.' },
            { id: 'opt_2', code: `    pass`, isCorrect: false, explanation: 'Does nothing.' },
            { id: 'opt_3', code: `    return True`, isCorrect: false, explanation: 'Falsely reports success.' }
          ],
          tests: [{ name: 'test_celery_retry_on_failure', passed: true }]
        }
      ],
      javascript: [
        {
          id: 'TICK-201',
          title: 'Express Middleware Missing next() Hanging HTTP Requests',
          severity: 'BLOCKER',
          reporter: 'Priya (QA Tester)',
          summary: 'Requests to /api/checkout hang indefinitely with 504 Gateway Timeout because auth middleware never calls next().',
          code: `function verifyApiKey(req, res, next) {\n  const key = req.headers['x-api-key'];\n  if (!key || key !== process.env.API_KEY) {\n    return res.status(401).json({ error: 'Unauthorized' });\n  }\n  // BUG: missing next() call when authorized! Request never moves to controller\n}`,
          options: [
            { id: 'opt_1', code: `  return next();`, isCorrect: true, explanation: 'Invoke next() to pass request control to downstream route handlers.' },
            { id: 'opt_2', code: `  return res.status(200);`, isCorrect: false, explanation: 'Sets status code without passing control.' },
            { id: 'opt_3', code: `  return true;`, isCorrect: false, explanation: 'Return boolean has no effect in Express.' }
          ],
          tests: [{ name: 'test_authorized_pipeline_proceeds', passed: true }]
        },
        {
          id: 'TICK-202',
          title: 'Async Array.map Missing Promise.all Synchronization',
          severity: 'CRITICAL',
          reporter: 'Dave (Senior Architect)',
          summary: 'Bulk order inventory check returns array of unresolved Promises [Promise, Promise] instead of verified items.',
          code: `async function validateStockForItems(items) {\n  // BUG: map returns array of promises, function does not await all\n  const results = items.map(async (item) => {\n    return await inventoryService.check(item.sku);\n  });\n  return results;\n}`,
          options: [
            { id: 'opt_1', code: `  const results = await Promise.all(items.map((item) => inventoryService.check(item.sku)));\n  return results;`, isCorrect: true, explanation: 'Wrap async mapped array in Promise.all() to await all concurrent stock checks.' },
            { id: 'opt_2', code: `  const results = items.forEach(async (item) => await inventoryService.check(item.sku));`, isCorrect: false, explanation: 'forEach ignores returned promises.' },
            { id: 'opt_3', code: `  const results = await items.map(item => item.sku);`, isCorrect: false, explanation: 'Awaiting a synchronous array does nothing.' }
          ],
          tests: [{ name: 'test_concurrent_inventory_resolved', passed: true }]
        },
        {
          id: 'TICK-203',
          title: 'Uncaught JSON.parse SyntaxError Crashing Node.js Process',
          severity: 'HIGH',
          reporter: 'Priya (QA Tester)',
          summary: 'Malformed webhook payloads crash the server process with SyntaxError: Unexpected token.',
          code: `app.post('/webhook', (req, res) => {\n  // BUG: JSON.parse throws synchronously if rawBody contains malformed JSON\n  const payload = JSON.parse(req.body.raw);\n  processWebhook(payload);\n  res.status(200).end();\n});`,
          options: [
            { id: 'opt_1', code: `  try {\n    const payload = JSON.parse(req.body.raw);\n    processWebhook(payload);\n    res.status(200).end();\n  } catch (err) {\n    return res.status(400).json({ error: 'Invalid JSON payload' });\n  }`, isCorrect: true, explanation: 'Wrap JSON.parse in try/catch and return HTTP 400 Bad Request on parsing errors.' },
            { id: 'opt_2', code: `  const payload = req.body.raw;`, isCorrect: false, explanation: 'Leaves string unparsed.' },
            { id: 'opt_3', code: `  process.exit(1);`, isCorrect: false, explanation: 'Terminates node process.' }
          ],
          tests: [{ name: 'test_malformed_json_graceful_reject', passed: true }]
        }
      ],
      java: [
        {
          id: 'TICK-201',
          title: 'Spring Controller Missing @RequestBody Annotation',
          severity: 'HIGH',
          reporter: 'Priya (QA Tester)',
          summary: 'POST payload arrives as null in Java DTO because @RequestBody was omitted on parameter.',
          code: `@PostMapping("/api/payment")\n// BUG: missing @RequestBody causes Spring to bind from query params instead of JSON\npublic ResponseEntity<PaymentResp> processPayment(PaymentDto dto) {\n    return ResponseEntity.ok(paymentService.charge(dto));\n}`,
          options: [
            { id: 'opt_1', code: `public ResponseEntity<PaymentResp> processPayment(@RequestBody PaymentDto dto) {`, isCorrect: true, explanation: 'Annotate parameter with @RequestBody so Jackson deserializes the JSON body into PaymentDto.' },
            { id: 'opt_2', code: `public ResponseEntity<PaymentResp> processPayment(@RequestParam PaymentDto dto) {`, isCorrect: false, explanation: '@RequestParam binds query parameters.' },
            { id: 'opt_3', code: `public ResponseEntity<PaymentResp> processPayment(@PathVariable PaymentDto dto) {`, isCorrect: false, explanation: '@PathVariable binds URL path variables.' }
          ],
          tests: [{ name: 'test_json_deserialization_binds', passed: true }]
        },
        {
          id: 'TICK-202',
          title: 'ConcurrentModificationException in Active Session Purge',
          severity: 'CRITICAL',
          reporter: 'Marcus (Project Manager)',
          summary: 'Purging inactive sessions throws ConcurrentModificationException during peak traffic.',
          code: `for (UserSession s : activeSessions) {\n    // BUG: removing item from Collection directly inside enhanced for-loop\n    if (s.isExpired()) {\n        activeSessions.remove(s);\n    }\n}`,
          options: [
            { id: 'opt_1', code: `    activeSessions.removeIf(UserSession::isExpired);`, isCorrect: true, explanation: 'Use Collection.removeIf() or an explicit Iterator.remove() to avoid concurrent modification.' },
            { id: 'opt_2', code: `    for (int i = 0; i < activeSessions.size(); i++) activeSessions.remove(i);`, isCorrect: false, explanation: 'Index shift bugs.' },
            { id: 'opt_3', code: `    activeSessions.clear();`, isCorrect: false, explanation: 'Erases all sessions indiscriminately.' }
          ],
          tests: [{ name: 'test_thread_safe_removal', passed: true }]
        }
      ],
      cpp: [
        {
          id: 'TICK-201',
          title: 'Memory Leak in Dynamic Image Buffer Allocator',
          severity: 'HIGH',
          reporter: 'Dave (Senior Architect)',
          summary: 'Raw pointer allocated with new[] is deallocated with single delete instead of delete[].',
          code: `void processFrame(size_t width, size_t height) {\n    uint8_t* buffer = new uint8_t[width * height * 4];\n    renderGraphics(buffer);\n    // BUG: scalar delete on array allocation causes memory leak / UB\n    delete buffer;\n}`,
          options: [
            { id: 'opt_1', code: `    delete[] buffer;`, isCorrect: true, explanation: 'Allocations made with new[] must always be released using delete[].' },
            { id: 'opt_2', code: `    free(buffer);`, isCorrect: false, explanation: 'Mixing new[] with C free() is undefined behavior.' },
            { id: 'opt_3', code: `    buffer = nullptr;`, isCorrect: false, explanation: 'Causes complete memory leak.' }
          ],
          tests: [{ name: 'test_valgrind_zero_leaks', passed: true }]
        },
        {
          id: 'TICK-202',
          title: 'Vector Iterator Invalidation During Filter Erase',
          severity: 'CRITICAL',
          reporter: 'Priya (QA Tester)',
          summary: 'Crash with SIGSEGV when erasing dead enemies from std::vector.',
          code: `for (auto it = enemies.begin(); it != enemies.end(); ++it) {\n    if (it->isDead()) {\n        // BUG: erase invalidates current iterator; ++it in loop causes crash\n        enemies.erase(it);\n    }\n}`,
          options: [
            { id: 'opt_1', code: `    enemies.erase(std::remove_if(enemies.begin(), enemies.end(), [](const auto& e) { return e.isDead(); }), enemies.end());`, isCorrect: true, explanation: 'Use the standard erase-remove idiom (or it = enemies.erase(it)).' },
            { id: 'opt_2', code: `    it = enemies.begin();`, isCorrect: false, explanation: 'Infinite loop.' },
            { id: 'opt_3', code: `    enemies.clear();`, isCorrect: false, explanation: 'Destroys all living enemies.' }
          ],
          tests: [{ name: 'test_safe_iterator_cleanup', passed: true }]
        }
      ]
    }
  },

  sde2: {
    title: 'Senior Software Engineer (SDE 2)',
    timeLimit: 150,
    baseCoins: 5000,
    difficultyLabel: 'Mid-Senior / Architecture & Concurrency',
    description: 'Solve race conditions, N+1 query bottlenecks, microservice sync failures, and distributed locks.',
    tasks: {
      python: [
        {
          id: 'TICK-301',
          title: 'Wallet Balance Race Condition in Concurrent Transfers',
          severity: 'BLOCKER',
          reporter: 'Dave (Senior Architect)',
          summary: 'Double-spending vulnerability: simultaneous balance deduction requests overwrite each other without atomic DB transaction lock.',
          code: `# Insecure balance withdrawal\naccount = db.query(Account).filter_by(id=acc_id).first()\nif account.balance >= amount:\n    # BUG: window between check and update allows concurrent double spend\n    account.balance -= amount\n    db.commit()`,
          options: [
            { id: 'opt_1', code: `# Atomic DB update with select for update lock\naccount = db.query(Account).with_for_update().filter_by(id=acc_id).first()\nif account.balance >= amount:\n    account.balance = Account.balance - amount\n    db.commit()`, isCorrect: true, explanation: 'Acquire row-level write lock with with_for_update() and perform atomic arithmetic update.' },
            { id: 'opt_2', code: `time.sleep(0.01)\naccount.balance -= amount`, isCorrect: false, explanation: 'Worsens race condition.' },
            { id: 'opt_3', code: `account.balance = max(0, account.balance - amount)`, isCorrect: false, explanation: 'Non-atomic without locking.' }
          ],
          tests: [{ name: 'test_concurrent_double_spend_prevented', passed: true }]
        },
        {
          id: 'TICK-302',
          title: 'N+1 Query Catastrophe in Order Serialization',
          severity: 'CRITICAL',
          reporter: 'Marcus (Project Manager)',
          summary: 'API latency surged to 8.4 seconds because loading 200 orders issues 200 separate SELECT customer queries.',
          code: `# BUG: Lazy loading triggers N individual queries for customer details\norders = db.query(Order).all()\nreturn [{"order_id": o.id, "customer": o.customer.name} for o in orders]`,
          options: [
            { id: 'opt_1', code: `orders = db.query(Order).options(joinedload(Order.customer)).all()\nreturn [{"order_id": o.id, "customer": o.customer.name} for o in orders]`, isCorrect: true, explanation: 'Eagerly join customer table using joinedload() to collapse N+1 queries into 1 single SQL JOIN.' },
            { id: 'opt_2', code: `orders = db.query(Order).limit(10).all()`, isCorrect: false, explanation: 'Drops required pagination.' },
            { id: 'opt_3', code: `orders = [o for o in db.query(Order)]`, isCorrect: false, explanation: 'Identical lazy-loading behavior.' }
          ],
          tests: [{ name: 'test_single_join_executed', passed: true }]
        },
        {
          id: 'TICK-303',
          title: 'Redis Cache Stampede (Dog-Piling) on Expired Hot Key',
          severity: 'HIGH',
          reporter: 'Dave (Senior Architect)',
          summary: 'When product catalog cache key expires, 10,000 concurrent requests hit PostgreSQL at once, taking down database.',
          code: `def get_product_details(product_id):\n    val = redis.get(f"prod:{product_id}")\n    if not val:\n        # BUG: Cache stampede! All concurrent threads query DB simultaneously\n        val = db.fetch_product(product_id)\n        redis.setex(f"prod:{product_id}", 300, val)\n    return val`,
          options: [
            { id: 'opt_1', code: `def get_product_details(product_id):\n    val = redis.get(f"prod:{product_id}")\n    if not val:\n        with redis.lock(f"lock:prod:{product_id}", timeout=5):\n            val = redis.get(f"prod:{product_id}")\n            if not val:\n                val = db.fetch_product(product_id)\n                redis.setex(f"prod:{product_id}", 300, val)\n    return val`, isCorrect: true, explanation: 'Use distributed mutex lock with double-checked locking to ensure only 1 thread recomputes the cache while others wait.' },
            { id: 'opt_2', code: `    redis.flushdb()`, isCorrect: false, explanation: 'Wipes Redis completely.' },
            { id: 'opt_3', code: `    return None`, isCorrect: false, explanation: 'Returns empty product to users.' }
          ],
          tests: [{ name: 'test_mutex_cache_stampede_prevented', passed: true }]
        }
      ],
      javascript: [
        {
          id: 'TICK-301',
          title: 'Event Loop Blocked by Synchronous Crypto Hash',
          severity: 'BLOCKER',
          reporter: 'Dave (Senior Architect)',
          summary: 'Using crypto.pbkdf2Sync inside high-traffic login route blocks Node.js single thread, causing 100% CPU lockup.',
          code: `app.post('/api/login', (req, res) => {\n  // BUG: pbkdf2Sync blocks the entire Node.js event loop for 80ms\n  const hash = crypto.pbkdf2Sync(req.body.password, salt, 100000, 64, 'sha512');\n  res.json({ token: generateToken(hash) });\n});`,
          options: [
            { id: 'opt_1', code: `app.post('/api/login', async (req, res) => {\n  // Asynchronous pbkdf2 delegates to libuv worker thread pool\n  crypto.pbkdf2(req.body.password, salt, 100000, 64, 'sha512', (err, hash) => {\n    if (err) return res.status(500).end();\n    res.json({ token: generateToken(hash) });\n  });\n});`, isCorrect: true, explanation: 'Offload CPU-heavy cryptographic operations to the libuv thread pool using async callbacks.' },
            { id: 'opt_2', code: `  const hash = req.body.password;`, isCorrect: false, explanation: 'Plaintext security violation.' },
            { id: 'opt_3', code: `  setImmediate(() => { const hash = crypto.pbkdf2Sync(...); });`, isCorrect: false, explanation: 'Still synchronous on event loop.' }
          ],
          tests: [{ name: 'test_event_loop_lag_under_10ms', passed: true }]
        },
        {
          id: 'TICK-302',
          title: 'Socket.io Memory Leak from Uncleaned Event Listeners',
          severity: 'CRITICAL',
          reporter: 'Priya (QA Tester)',
          summary: 'Server crashed with MaxListenersExceededWarning; disconnected user sockets retain memory in global dispatcher.',
          code: `io.on('connection', (socket) => {\n  // BUG: Global bus listener added on connection but never removed on disconnect\n  eventBus.on('price_update', (data) => {\n    socket.emit('price', data);\n  });\n});`,
          options: [
            { id: 'opt_1', code: `io.on('connection', (socket) => {\n  const handler = (data) => socket.emit('price', data);\n  eventBus.on('price_update', handler);\n  socket.on('disconnect', () => {\n    eventBus.removeListener('price_update', handler);\n  });\n});`, isCorrect: true, explanation: 'Remove listener callback upon socket disconnect event to prevent garbage collection leaks.' },
            { id: 'opt_2', code: `  eventBus.setMaxListeners(100000);`, isCorrect: false, explanation: 'Hides warning without fixing memory leak.' },
            { id: 'opt_3', code: `  socket.disconnect();`, isCorrect: false, explanation: 'Immediately disconnects users.' }
          ],
          tests: [{ name: 'test_listeners_cleaned_on_disconnect', passed: true }]
        }
      ],
      java: [
        {
          id: 'TICK-301',
          title: 'Deadlock in Multithreaded Bank Account Transfer',
          severity: 'BLOCKER',
          reporter: 'Dave (Senior Architect)',
          summary: 'Mutual deadlock occurred when Account A transferred to B while Account B simultaneously transferred to A.',
          code: `public void transfer(Account from, Account to, BigDecimal amt) {\n    // BUG: Unordered lock acquisition causes ABBA circular deadlock\n    synchronized (from) {\n        synchronized (to) {\n            from.debit(amt);\n            to.credit(amt);\n        }\n    }\n}`,
          options: [
            { id: 'opt_1', code: `    Account first = from.getId() < to.getId() ? from : to;\n    Account second = from.getId() < to.getId() ? to : from;\n    synchronized (first) {\n        synchronized (second) {\n            from.debit(amt);\n            to.credit(amt);\n        }\n    }`, isCorrect: true, explanation: 'Enforce deterministic global lock acquisition order based on unique Account ID to break circular wait.' },
            { id: 'opt_2', code: `    synchronized (this) { from.debit(amt); to.credit(amt); }`, isCorrect: false, explanation: 'Serializes entire system to single thread.' },
            { id: 'opt_3', code: `    from.debit(amt); to.credit(amt);`, isCorrect: false, explanation: 'Un-synchronized data race.' }
          ],
          tests: [{ name: 'test_circular_transfer_deadlock_free', passed: true }]
        },
        {
          id: 'TICK-302',
          title: 'Hibernate StaleObjectStateException in Optimistic Lock',
          severity: 'HIGH',
          reporter: 'Marcus (Project Manager)',
          summary: 'Concurrent product catalog edits fail ungracefully without optimistic retry strategy.',
          code: `@Version\nprivate Long version;\n\npublic void updateInventory(Long id, int delta) {\n    // BUG: Missing retry loop catches StaleObjectStateException and drops update\n    Product p = productRepo.findById(id).orElseThrow();\n    p.setStock(p.getStock() + delta);\n    productRepo.save(p);\n}`,
          options: [
            { id: 'opt_1', code: `@Retryable(value = { ObjectOptimisticLockingFailureException.class }, maxAttempts = 3, backoff = @Backoff(delay = 100))\npublic void updateInventory(Long id, int delta) {\n    Product p = productRepo.findById(id).orElseThrow();\n    p.setStock(p.getStock() + delta);\n    productRepo.save(p);\n}`, isCorrect: true, explanation: 'Apply Spring @Retryable with exponential backoff on optimistic locking failures.' },
            { id: 'opt_2', code: `    // remove @Version`, isCorrect: false, explanation: 'Causes silent lost updates.' },
            { id: 'opt_3', code: `    try { productRepo.save(p); } catch (Exception e) {}`, isCorrect: false, explanation: 'Swallows exception without saving.' }
          ],
          tests: [{ name: 'test_optimistic_retry_succeeds', passed: true }]
        }
      ],
      cpp: [
        {
          id: 'TICK-301',
          title: 'Dangling Reference in Asynchronous Lambda Capture',
          severity: 'BLOCKER',
          reporter: 'Dave (Senior Architect)',
          summary: 'Capturing local stack variable by reference [&] in thread pool task causes segmentation fault when stack frame unwinds.',
          code: `void dispatchNetworkRequest(const std::string& url) {\n    std::string payload = buildPayload();\n    // BUG: [&] captures payload by reference, which goes out of scope before thread executes!\n    threadPool.enqueue([&]() {\n        httpClient.post(url, payload);\n    });\n}`,
          options: [
            { id: 'opt_1', code: `    threadPool.enqueue([url, payload = std::move(payload)]() {\n        httpClient.post(url, payload);\n    });`, isCorrect: true, explanation: 'Capture payload by value or move into the lambda closure to ensure life-cycle ownership.' },
            { id: 'opt_2', code: `    threadPool.enqueue([&url, &payload]() { httpClient.post(url, payload); });`, isCorrect: false, explanation: 'Still captures dangling references.' },
            { id: 'opt_3', code: `    sleep(1);`, isCorrect: false, explanation: 'Does not guarantee safety.' }
          ],
          tests: [{ name: 'test_safe_thread_closure_lifetime', passed: true }]
        },
        {
          id: 'TICK-302',
          title: 'Data Race on Shared Cache Without Mutex Protection',
          severity: 'CRITICAL',
          reporter: 'Priya (QA Tester)',
          summary: 'Concurrent read and write requests to fast cache map cause crash detected by ThreadSanitizer.',
          code: `std::unordered_map<int, UserData> cache;\n\nUserData getUser(int id) {\n    // BUG: unsynchronized read while other threads write into map\n    return cache[id];\n}`,
          options: [
            { id: 'opt_1', code: `std::shared_mutex rwMutex;\nstd::unordered_map<int, UserData> cache;\n\nUserData getUser(int id) {\n    std::shared_lock<std::shared_mutex> lock(rwMutex);\n    auto it = cache.find(id);\n    return (it != cache.end()) ? it->second : UserData{};\n}`, isCorrect: true, explanation: 'Use std::shared_mutex with shared_lock for thread-safe concurrent reads.' },
            { id: 'opt_2', code: `    volatile auto val = cache[id];`, isCorrect: false, explanation: 'volatile does not provide thread synchronization.' },
            { id: 'opt_3', code: `    cache.rehash(1000);`, isCorrect: false, explanation: 'Causes immediate corruption.' }
          ],
          tests: [{ name: 'test_thread_sanitizer_clean', passed: true }]
        }
      ]
    }
  },

  sde3: {
    title: 'Principal / Lead Architect (SDE 3)',
    timeLimit: 120,
    baseCoins: 10000,
    difficultyLabel: 'Principal / Distributed Systems & High Performance',
    description: 'Resolve distributed transaction deadlocks, high-frequency cache contention, and mission-critical production outages.',
    tasks: {
      python: [
        {
          id: 'TICK-401',
          title: 'Distributed Redis Lock Lease Expiration During Long Job',
          severity: 'BLOCKER',
          reporter: 'Dave (Senior Architect)',
          summary: 'Critical cron process exceeded 30s lock TTL, allowing a second replica to acquire lock and execute duplicate billing batch.',
          code: `def run_billing_batch():\n    lock = redis_client.lock("billing_lock", timeout=30)\n    if lock.acquire(blocking=False):\n        # BUG: if processing takes 40s, lock expires and replica runs concurrently!\n        process_million_invoices()\n        lock.release()`,
          options: [
            { id: 'opt_1', code: `def run_billing_batch():\n    # Use Redlock with background watchdog heartbeat thread to auto-extend lock lease\n    with redis_client.lock("billing_lock", timeout=30, auto_renewal=True) as lock:\n        process_million_invoices()`, isCorrect: true, explanation: 'Implement lock renewal (heartbeat watchdog) or Redlock auto-extension while work is in flight.' },
            { id: 'opt_2', code: `    lock = redis_client.lock("billing_lock", timeout=9999999)`, isCorrect: false, explanation: 'If worker crashes, lock is frozen indefinitely.' },
            { id: 'opt_3', code: `    redis_client.flushall()`, isCorrect: false, explanation: 'Wipes entire Redis database.' }
          ],
          tests: [{ name: 'test_heartbeat_lease_extension', passed: true }]
        },
        {
          id: 'TICK-402',
          title: 'Distributed Saga Partial Rollback Failure',
          severity: 'CRITICAL',
          reporter: 'Marcus (Project Manager)',
          summary: 'When payment fails in flight booking, seat reservation is never released because compensating transaction is omitted.',
          code: `async function orchestrateBooking(bookingDto):\n    seat = await reserveSeat(bookingDto.flight_id)\n    try:\n        payment = await chargeCard(bookingDto.amount)\n    except PaymentFailedException:\n        # BUG: Seat remains locked in inventory! Missing compensating action\n        raise BookingFailedException("Payment declined")`,
          options: [
            { id: 'opt_1', code: `    except PaymentFailedException:\n        # Execute compensating saga action\n        await releaseSeatReservation(seat.id)\n        await notifyCustomerPaymentFailure(bookingDto.user_id)\n        raise BookingFailedException("Payment declined; seat released")`, isCorrect: true, explanation: 'Implement compensating transaction in Saga pattern to guarantee eventual consistency across microservices.' },
            { id: 'opt_2', code: `    except PaymentFailedException:\n        pass`, isCorrect: false, explanation: 'Confirms booking without collecting payment.' },
            { id: 'opt_3', code: `    except PaymentFailedException:\n        return orchestrateBooking(bookingDto)`, isCorrect: false, explanation: 'Infinite retry storm.' }
          ],
          tests: [{ name: 'test_compensating_action_releases_inventory', passed: true }]
        }
      ],
      javascript: [
        {
          id: 'TICK-401',
          title: 'V8 Stream Backpressure Ignored Causing Out-Of-Memory',
          severity: 'BLOCKER',
          reporter: 'Dave (Senior Architect)',
          summary: 'ETL worker processing 10GB CSV crashes with JavaScript heap out of memory because writer backpressure is ignored.',
          code: `readableStream.on('data', (chunk) => {\n  // BUG: ignores return value of write(); does not pause readableStream\n  writableStream.write(transform(chunk));\n});`,
          options: [
            { id: 'opt_1', code: `// Respect Node.js stream backpressure using pipeline or pipe\nconst { pipeline } = require('stream/promises');\nawait pipeline(readableStream, transformStream, writableStream);`, isCorrect: true, explanation: 'Use stream.pipeline() to automatically handle backpressure, errors, and resource cleanup.' },
            { id: 'opt_2', code: `  v8.setFlagsFromString('--max-old-space-size=64000');`, isCorrect: false, explanation: 'Masks problem until next larger file crashes.' },
            { id: 'opt_3', code: `  setTimeout(() => writableStream.write(chunk), 100);`, isCorrect: false, explanation: 'Unbounded memory buffering.' }
          ],
          tests: [{ name: 'test_backpressure_memory_bounded_under_80mb', passed: true }]
        },
        {
          id: 'TICK-402',
          title: 'Split-Brain Risk in Raft Heartbeat Timeout Calculation',
          severity: 'CRITICAL',
          reporter: 'Marcus (Project Manager)',
          summary: 'Clock skew between nodes triggers spurious leader elections under network jitter.',
          code: `function checkLeaderHeartbeat(lastHeartbeatTime) {\n  // BUG: deterministic constant timeout triggers simultaneous election campaigns\n  return Date.now() - lastHeartbeatTime > 150;\n}`,
          options: [
            { id: 'opt_1', code: `function checkLeaderHeartbeat(lastHeartbeatTime, randomizedTimeout) {\n  // Raft requires randomized election timeout between 150ms and 300ms to split votes\n  return Date.now() - lastHeartbeatTime > randomizedTimeout;\n}`, isCorrect: true, explanation: 'Raft consensus requires randomized election timeout (e.g. 150-300ms) to prevent split-vote deadlocks.' },
            { id: 'opt_2', code: `  return false;`, isCorrect: false, explanation: 'Leader never expires.' },
            { id: 'opt_3', code: `  return true;`, isCorrect: false, explanation: 'Continuous election churn.' }
          ],
          tests: [{ name: 'test_randomized_election_timeout', passed: true }]
        }
      ],
      java: [
        {
          id: 'TICK-401',
          title: 'Garbage Collection Thrashing from Unpooled Direct ByteBuffers',
          severity: 'BLOCKER',
          reporter: 'Dave (Senior Architect)',
          summary: 'Netty gateway latency p99 spiked to 4.2 seconds due to stop-the-world GC invocations on ByteBuffer allocation.',
          code: `public ByteBuf allocatePacketBuffer(int size) {\n    // BUG: Allocating unpooled buffers forces costly direct OS memory allocation\n    return Unpooled.directBuffer(size);\n}`,
          options: [
            { id: 'opt_1', code: `public ByteBuf allocatePacketBuffer(int size) {\n    // Use Netty pooled allocator to recycle buffers with zero GC churn\n    return PooledByteBufAllocator.DEFAULT.directBuffer(size);\n}`, isCorrect: true, explanation: 'Use pooled buffer allocator (PooledByteBufAllocator) to reuse memory chunks without invoking GC.' },
            { id: 'opt_2', code: `    System.gc(); return Unpooled.directBuffer(size);`, isCorrect: false, explanation: 'Triggers stop-the-world pause on every packet!' },
            { id: 'opt_3', code: `    return null;`, isCorrect: false, explanation: 'Breaks network communication.' }
          ],
          tests: [{ name: 'test_zero_gc_allocation_overhead', passed: true }]
        },
        {
          id: 'TICK-402',
          title: 'Distributed Transaction Lock Leak in Two-Phase Commit',
          severity: 'CRITICAL',
          reporter: 'Priya (QA Tester)',
          summary: 'Participant node failure during PREPARE phase leaves database row locks orphaned indefinitely.',
          code: `public void onPrepareResponse(Participant p, boolean ready) {\n    if (!ready) {\n        // BUG: missing broadcast of ABORT message to other participants\n        log.error("Transaction aborted by " + p.getId());\n    }\n}`,
          options: [
            { id: 'opt_1', code: `    if (!ready) {\n        // Broadcast ABORT to all participants to release acquired row locks\n        participants.forEach(Participant::abort);\n        coordinatorLog.recordAbort(txId);\n    }`, isCorrect: true, explanation: 'Coordinator must actively broadcast ABORT to all participants upon any single failure to unlock rows.' },
            { id: 'opt_2', code: `    p.commit();`, isCorrect: false, explanation: 'Commits on failed node.' },
            { id: 'opt_3', code: `    Thread.sleep(10000);`, isCorrect: false, explanation: 'Blocks thread without unlocking.' }
          ],
          tests: [{ name: 'test_abort_broadcast_unlocks_all_nodes', passed: true }]
        }
      ],
      cpp: [
        {
          id: 'TICK-401',
          title: 'False Sharing on High-Frequency Order Book Counter',
          severity: 'BLOCKER',
          reporter: 'Dave (Senior Architect)',
          summary: 'L1 cache line thrashing across CPU cores degrades order processing throughput by 70%.',
          code: `struct ThreadStats {\n    // BUG: adjacent atomic variables reside on same 64-byte CPU cache line\n    std::atomic<uint64_t> thread1OrdersProcessed;\n    std::atomic<uint64_t> thread2OrdersProcessed;\n};`,
          options: [
            { id: 'opt_1', code: `struct alignas(hardware_destructive_interference_size) ThreadStats {\n    alignas(64) std::atomic<uint64_t> thread1OrdersProcessed;\n    alignas(64) std::atomic<uint64_t> thread2OrdersProcessed;\n};`, isCorrect: true, explanation: 'Align atomic variables to separate 64-byte cache lines with alignas(64) to eliminate false sharing.' },
            { id: 'opt_2', code: `    uint64_t thread1OrdersProcessed;`, isCorrect: false, explanation: 'Removes atomicity.' },
            { id: 'opt_3', code: `    volatile uint64_t thread1OrdersProcessed;`, isCorrect: false, explanation: 'volatile does not align cache boundaries.' }
          ],
          tests: [{ name: 'test_cache_line_isolated', passed: true }]
        },
        {
          id: 'TICK-402',
          title: 'ABA Problem in Lock-Free Concurrent Stack',
          severity: 'CRITICAL',
          reporter: 'Marcus (Project Manager)',
          summary: 'Intervening push and pop by concurrent worker causes compare_and_swap to succeed with corrupted node link.',
          code: `Node* pop() {\n    Node* oldHead = head.load();\n    // BUG: classic ABA vulnerability if oldHead memory address was freed and reallocated\n    while (oldHead && !head.compare_exchange_weak(oldHead, oldHead->next)) {}\n    return oldHead;\n}`,
          options: [
            { id: 'opt_1', code: `// Use tagged pointers / double-word CAS with generational version counter\nTaggedPointer oldHead = head.load();\nwhile (oldHead.ptr && !head.compare_exchange_weak(oldHead, {oldHead.ptr->next, oldHead.tag + 1})) {}`, isCorrect: true, explanation: 'Incorporate generational tag / counter or hazard pointers to prevent ABA stale pointer reuse.' },
            { id: 'opt_2', code: `    delete oldHead; return nullptr;`, isCorrect: false, explanation: 'Destroys stack element.' },
            { id: 'opt_3', code: `    std::mutex mtx; std::lock_guard<std::mutex> lk(mtx);`, isCorrect: false, explanation: 'Defeats lock-free concurrency.' }
          ],
          tests: [{ name: 'test_tagged_pointer_aba_safe', passed: true }]
        }
      ]
    }
  }
};

module.exports = { CHALLENGES_DATABASE };

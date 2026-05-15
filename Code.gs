//==============================================================//
//                POWER ELITE LICENSE SERVER                    //
//                 GOOGLE APPS SCRIPT BACKEND                   //
//==============================================================//

//===================== CONFIG =================================//
const SHEET_ID = "1kUdHtWyuIgsFvUltMC8nAP2k2SF1Cq76IUsa5mfJuUQ";

const USERS_SHEET    = "USERS";
const LICENSES_SHEET = "LICENSES";
const LOGS_SHEET     = "LOGS";
const SETTINGS_SHEET = "SETTINGS";
const PAYMENTS_SHEET = "PAYMENTS";
const SIGNALS_SHEET  = "SIGNALS";
const BLACKLIST_SHEET = "BLACKLIST";
const TRADES_SHEET = "TRADES";

const API_SECRET = "POWER_ELITE_ULTRA_SECRET_2026";

const MAX_TIME_DIFF = 30; // segundos
const RATE_LIMIT_SECONDS = 10;

// LICENSES columns, based on your current sheet:
// A LICENSE_KEY
// B MT5_ACCOUNT
// C HWID
// D PLAN
// E ACTIVE
// F EXPIRES_AT
// G MAX_LOTS
// H ALLOWED_SYMBOLS
// I ALLOWED_TIMEFRAMES
// J LAST_IP
// K LAST_LOGIN
// L LAST_VERSION
// M NOTES
const COL_LICENSE_KEY = 1;
const COL_MT5_ACCOUNT = 2;
const COL_HWID = 3;
const COL_PLAN = 4;
const COL_ACTIVE = 5;
const COL_EXPIRES_AT = 6;
const COL_MAX_LOTS = 7;
const COL_ALLOWED_SYMBOLS = 8;
const COL_ALLOWED_TIMEFRAMES = 9;
const COL_LAST_IP = 10;
const COL_LAST_LOGIN = 11;
const COL_LAST_VERSION = 12;
const COL_NOTES = 13;

//==============================================================//
//                    MAIN ENDPOINT                             //
//==============================================================//
function doPost(e)
{
  try
  {
    const body = JSON.parse(e.postData.contents || "{}");
    const action = sanitize(body.action);

    // Compatibility with MQL5:
    // It can post { account, hwid, bot } without licenseKey.
    if(!action && (body.licenseKey || body.license || body.account))
    {
      return validateLicense(body);
    }

    if(action === "validate")
      return validateLicense(body);

    if(action === "getLicenses")
      return getLicenses();

    if(action === "createLicense")
      return createLicense(body.license);

    if(action === "updateLicense")
      return updateLicense(body.id, body.patch);

    if(action === "deleteLicense")
      return deleteLicense(body.id);

    if(action === "getLogs")
      return getLogs();

    if(action === "recordTrade")
      return recordTrade(body.trade);

    if(action === "getTrades")
      return getTrades(body.limit);

    if(action === "getTradeStats")
      return getTradeStats();

    if(action === "getBlacklist")
      return getBlacklist();

    if(action === "addBlacklist")
      return addBlacklist(body.entry);

    if(action === "removeBlacklist")
      return removeBlacklist(body.id);

    return jsonResponse({
      success:false,
      message:"INVALID_ACTION"
    });
  }
  catch(error)
  {
    return jsonResponse({
      success:false,
      message:error.toString()
    });
  }
}

//==============================================================//
//                    ADMIN: GET LICENSES                       //
//==============================================================//
function getLicenses()
{
  const sheet = getLicensesSheet();
  const rows = sheet.getDataRange().getValues();
  const licenses = [];

  for(let i = 1; i < rows.length; i++)
  {
    const row = rows[i];

    licenses.push({
      id: String(i + 1),
      licenseKey: sanitize(row[COL_LICENSE_KEY - 1]),
      active: isTrue(row[COL_ACTIVE - 1]),
      expiration: formatDateOnly(row[COL_EXPIRES_AT - 1]),
      hwid: sanitize(row[COL_HWID - 1]) || "UNASSIGNED",
      account: sanitize(row[COL_MT5_ACCOUNT - 1]),
      version: sanitize(row[COL_LAST_VERSION - 1]),
      lastLogin: formatDateTime(row[COL_LAST_LOGIN - 1]) || "Never",
      online: false
    });
  }

  return jsonResponse({
    success:true,
    licenses:licenses
  });
}

//==============================================================//
//                    ADMIN: CREATE LICENSE                     //
//==============================================================//
function createLicense(data)
{
  data = data || {};

  const licenseKey = sanitize(data.licenseKey);
  const expiration = sanitize(data.expiration);
  const account = sanitize(data.account);
  const version = sanitize(data.version);
  const active = data.active === true || String(data.active).toUpperCase() === "TRUE";

  if(!licenseKey || !expiration || !account || !version)
  {
    return jsonResponse({
      success:false,
      message:"MISSING_LICENSE_FIELDS"
    });
  }

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);

  try
  {
    const sheet = getLicensesSheet();

    if(findLicenseRow(licenseKey) !== -1)
    {
      return jsonResponse({
        success:false,
        message:"LICENSE_ALREADY_EXISTS"
      });
    }

    sheet.appendRow([
      licenseKey,              // A LICENSE_KEY
      account,                 // B MT5_ACCOUNT
      "",                      // C HWID
      "STANDARD",              // D PLAN
      active ? "TRUE" : "FALSE", // E ACTIVE
      new Date(expiration),    // F EXPIRES_AT
      "",                      // G MAX_LOTS
      "",                      // H ALLOWED_SYMBOLS
      "",                      // I ALLOWED_TIMEFRAMES
      "",                      // J LAST_IP
      "",                      // K LAST_LOGIN
      version,                 // L LAST_VERSION
      ""                       // M NOTES
    ]);

    return jsonResponse({
      success:true,
      message:"LICENSE_CREATED"
    });
  }
  finally
  {
    lock.releaseLock();
  }
}

//==============================================================//
//                    ADMIN: UPDATE LICENSE                     //
//==============================================================//
function updateLicense(id, patch)
{
  patch = patch || {};

  const rowNumber = Number(id);
  const sheet = getLicensesSheet();

  if(!isValidDataRow(sheet, rowNumber))
  {
    return jsonResponse({
      success:false,
      message:"LICENSE_NOT_FOUND"
    });
  }

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);

  try
  {
    if(patch.licenseKey !== undefined)
      sheet.getRange(rowNumber, COL_LICENSE_KEY).setValue(sanitize(patch.licenseKey));

    if(patch.account !== undefined)
      sheet.getRange(rowNumber, COL_MT5_ACCOUNT).setValue(sanitize(patch.account));

    if(patch.hwid !== undefined)
    {
      const hwid = sanitize(patch.hwid);
      sheet.getRange(rowNumber, COL_HWID).setValue(hwid === "UNASSIGNED" ? "" : hwid);
    }

    if(patch.active !== undefined)
    {
      const active = patch.active === true || String(patch.active).toUpperCase() === "TRUE";
      sheet.getRange(rowNumber, COL_ACTIVE).setValue(active ? "TRUE" : "FALSE");
    }

    if(patch.expiration !== undefined)
      sheet.getRange(rowNumber, COL_EXPIRES_AT).setValue(new Date(sanitize(patch.expiration)));

    if(patch.version !== undefined)
      sheet.getRange(rowNumber, COL_LAST_VERSION).setValue(sanitize(patch.version));

    return jsonResponse({
      success:true,
      message:"LICENSE_UPDATED"
    });
  }
  finally
  {
    lock.releaseLock();
  }
}

//==============================================================//
//                    ADMIN: DELETE LICENSE                     //
//==============================================================//
function deleteLicense(id)
{
  const rowNumber = Number(id);
  const sheet = getLicensesSheet();

  if(!isValidDataRow(sheet, rowNumber))
  {
    return jsonResponse({
      success:false,
      message:"LICENSE_NOT_FOUND"
    });
  }

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);

  try
  {
    sheet.deleteRow(rowNumber);

    return jsonResponse({
      success:true,
      message:"LICENSE_DELETED"
    });
  }
  finally
  {
    lock.releaseLock();
  }
}

//==============================================================//
//                    ADMIN: GET LOGS                           //
//==============================================================//
function getLogs()
{
  const sheet = getOrCreateSheet(
    LOGS_SHEET,
    [
      "DATE",
      "LICENSE_KEY",
      "MT5_ACCOUNT",
      "HWID",
      "RESULT"
    ]
  );

  const rows = sheet.getDataRange().getValues();
  const logs = [];

  for(let i = rows.length - 1; i >= 1; i--)
  {
    const row = rows[i];

    logs.push({
      id: String(i + 1),
      date: formatDateTime(row[0]),
      license: sanitize(row[1]),
      account: sanitize(row[2]),
      hwid: sanitize(row[3]),
      result: sanitize(row[4])
    });

    if(logs.length >= 100)
      break;
  }

  return jsonResponse({
    success:true,
    logs:logs
  });
}

//==============================================================//
//                    ADMIN: GET TRADES                         //
//==============================================================//
function getTrades(limit)
{
  const sheet = getTradesSheet();
  const rows = sheet.getDataRange().getValues();
  const trades = [];
  const maxRows = Math.max(1, Math.min(Number(limit || 200), 1000));

  for(let i = rows.length - 1; i >= 1; i--)
  {
    const row = rows[i];

    trades.push({
      id: String(i + 1),
      date: formatDateTime(row[0]),
      account: sanitize(row[1]),
      license: sanitize(row[2]),
      symbol: sanitize(row[3]),
      type: sanitize(row[4]),
      volume: Number(row[5] || 0),
      openPrice: Number(row[6] || 0),
      closePrice: Number(row[7] || 0),
      profit: Number(row[8] || 0),
      commission: Number(row[9] || 0),
      swap: Number(row[10] || 0),
      netProfit: Number(row[11] || 0),
      result: sanitize(row[12]),
      ticket: sanitize(row[13]),
      positionId: sanitize(row[14]),
      magic: sanitize(row[15]),
      bot: sanitize(row[16]),
      version: sanitize(row[17]),
      closeReason: sanitize(row[18])
    });

    if(trades.length >= maxRows)
      break;
  }

  return jsonResponse({
    success:true,
    trades:trades
  });
}

//==============================================================//
//                    ADMIN: GET TRADE STATS                    //
//==============================================================//
function getTradeStats()
{
  const sheet = getTradesSheet();
  const rows = sheet.getDataRange().getValues();
  const byAccount = {};

  for(let i = 1; i < rows.length; i++)
  {
    const row = rows[i];
    const account = sanitize(row[1]);

    if(!account)
      continue;

    const netProfit = Number(row[11] || 0);
    const result = sanitize(row[12]).toUpperCase();

    if(!byAccount[account])
    {
      byAccount[account] = {
        account:account,
        license:sanitize(row[2]),
        total:0,
        wins:0,
        losses:0,
        breakeven:0,
        netProfit:0,
        grossProfit:0,
        grossLoss:0,
        lastTrade:""
      };
    }

    const stats = byAccount[account];

    stats.total++;
    stats.netProfit += netProfit;

    if(netProfit > 0)
      stats.grossProfit += netProfit;
    else if(netProfit < 0)
      stats.grossLoss += netProfit;

    if(result === "WIN")
      stats.wins++;
    else if(result === "LOSS")
      stats.losses++;
    else
      stats.breakeven++;

    stats.lastTrade = formatDateTime(row[0]) || stats.lastTrade;

    if(!stats.license)
      stats.license = sanitize(row[2]);
  }

  const stats = Object.keys(byAccount)
    .map(function(account)
    {
      const item = byAccount[account];
      item.winRate = item.total ? Math.round((item.wins / item.total) * 10000) / 100 : 0;
      item.netProfit = Math.round(item.netProfit * 100) / 100;
      item.grossProfit = Math.round(item.grossProfit * 100) / 100;
      item.grossLoss = Math.round(item.grossLoss * 100) / 100;
      return item;
    })
    .sort(function(a, b)
    {
      return b.total - a.total;
    });

  return jsonResponse({
    success:true,
    stats:stats
  });
}

//==============================================================//
//                    BOT: RECORD TRADE RESULT                  //
//==============================================================//
function recordTrade(data)
{
  data = data || {};

  const account = sanitize(data.account);
  const symbol = sanitize(data.symbol);
  const type = sanitize(data.type);
  const ticket = sanitize(data.ticket);
  const positionId = sanitize(data.positionId);

  if(!account || !symbol || !ticket)
  {
    return jsonResponse({
      success:false,
      message:"MISSING_TRADE_FIELDS"
    });
  }

  const sheet = getTradesSheet();

  if(findTradeByTicket(ticket) !== -1)
  {
    return jsonResponse({
      success:true,
      message:"TRADE_ALREADY_RECORDED"
    });
  }

  const license = getLicenseKeyByAccount(account) || sanitize(data.license || data.licenseKey);
  const profit = Number(data.profit || 0);
  const commission = Number(data.commission || 0);
  const swap = Number(data.swap || 0);
  const netProfit = Number(data.netProfit !== undefined ? data.netProfit : profit + commission + swap);
  const result = netProfit > 0 ? "WIN" : netProfit < 0 ? "LOSS" : "BREAKEVEN";
  const closeTime = parseDateValue(data.closeTime) || new Date();

  sheet.appendRow([
    closeTime,
    account,
    license,
    symbol,
    type,
    Number(data.volume || 0),
    Number(data.openPrice || 0),
    Number(data.closePrice || 0),
    profit,
    commission,
    swap,
    netProfit,
    result,
    ticket,
    positionId,
    sanitize(data.magic),
    sanitize(data.bot),
    sanitize(data.version),
    sanitize(data.closeReason)
  ]);

  return jsonResponse({
    success:true,
    message:"TRADE_RECORDED",
    result:result,
    netProfit:netProfit
  });
}

//==============================================================//
//                    ADMIN: GET BLACKLIST                      //
//==============================================================//
function getBlacklist()
{
  const sheet = getOrCreateSheet(
    BLACKLIST_SHEET,
    [
      "LICENSE_KEY",
      "HWID",
      "REASON",
      "DATE"
    ]
  );

  const rows = sheet.getDataRange().getValues();
  const blacklist = [];

  for(let i = 1; i < rows.length; i++)
  {
    const row = rows[i];

    blacklist.push({
      id: String(i + 1),
      license: sanitize(row[0]),
      hwid: sanitize(row[1]) || "UNASSIGNED",
      reason: sanitize(row[2]),
      date: formatDateOnly(row[3])
    });
  }

  return jsonResponse({
    success:true,
    blacklist:blacklist
  });
}

//==============================================================//
//                    ADMIN: ADD BLACKLIST                      //
//==============================================================//
function addBlacklist(data)
{
  data = data || {};

  const license = sanitize(data.license);
  const hwid = sanitize(data.hwid);
  const reason = sanitize(data.reason) || "Manual restriction";

  if(!license && !hwid)
  {
    return jsonResponse({
      success:false,
      message:"MISSING_BLACKLIST_TARGET"
    });
  }

  const sheet = getOrCreateSheet(
    BLACKLIST_SHEET,
    [
      "LICENSE_KEY",
      "HWID",
      "REASON",
      "DATE"
    ]
  );

  sheet.appendRow([
    license,
    hwid === "UNASSIGNED" ? "" : hwid,
    reason,
    new Date()
  ]);

  return jsonResponse({
    success:true,
    message:"BLACKLIST_ADDED"
  });
}

//==============================================================//
//                    ADMIN: REMOVE BLACKLIST                   //
//==============================================================//
function removeBlacklist(id)
{
  const rowNumber = Number(id);
  const sheet = getOrCreateSheet(
    BLACKLIST_SHEET,
    [
      "LICENSE_KEY",
      "HWID",
      "REASON",
      "DATE"
    ]
  );

  if(!isValidDataRow(sheet, rowNumber))
  {
    return jsonResponse({
      success:false,
      message:"BLACKLIST_ENTRY_NOT_FOUND"
    });
  }

  sheet.deleteRow(rowNumber);

  return jsonResponse({
    success:true,
    message:"BLACKLIST_REMOVED"
  });
}

//==============================================================//
//                 VALIDATE LICENSE                             //
//==============================================================//
function validateLicense(data)
{
  let license = sanitize(data.license || data.licenseKey);
  const account = sanitize(data.account);
  const hwid = sanitize(data.hwid);
  const timestamp = Number(data.timestamp || 0);
  const signature = sanitize(data.signature);
  const version = sanitize(data.version || data.bot || "");

  if(!account || !hwid)
  {
    logAttempt(license, account, hwid, "MISSING_FIELDS");
    return deny("MISSING_FIELDS");
  }

  // If your EA sends timestamp + signature, validate HMAC.
  // If it does not, accept legacy dashboard/EA payloads.
  if(timestamp || signature)
  {
    if(!timestamp || !signature)
    {
      logAttempt(license, account, hwid, "MISSING_SIGNATURE_FIELDS");
      return deny("MISSING_SIGNATURE_FIELDS");
    }

    const now = Math.floor(Date.now() / 1000);

    if(Math.abs(now - timestamp) > MAX_TIME_DIFF)
    {
      logAttempt(license, account, hwid, "TIMESTAMP_EXPIRED");
      return deny("TIMESTAMP_EXPIRED");
    }

    const raw = license + account + hwid + timestamp;
    const expectedSignature = generateHmac(raw);

    if(expectedSignature !== signature)
    {
      logAttempt(license, account, hwid, "INVALID_SIGNATURE");
      return deny("INVALID_SIGNATURE");
    }
  }

  const rateLimitKey = license || account;

  if(isRateLimited(rateLimitKey))
  {
    logAttempt(license, account, hwid, "RATE_LIMIT");
    return deny("RATE_LIMIT");
  }

  if(isBlacklisted(license, hwid))
  {
    logAttempt(license, account, hwid, "BLACKLISTED");
    return deny("BLACKLISTED");
  }

  const sheet = getLicensesSheet();
  const rows = sheet.getDataRange().getValues();

  for(let i = 1; i < rows.length; i++)
  {
    const row = rows[i];

    const rowLicense = sanitize(row[COL_LICENSE_KEY - 1]);
    const accountNumber = sanitize(row[COL_MT5_ACCOUNT - 1]);
    const currentHWID = sanitize(row[COL_HWID - 1]);
    const active = isTrue(row[COL_ACTIVE - 1]);
    const expiration = row[COL_EXPIRES_AT - 1];

    const licenseMatches = license !== "" && rowLicense === license;
    const accountMatches = license === "" && accountNumber !== "" && accountNumber === account;

    if(licenseMatches || accountMatches)
    {
      license = rowLicense;

      if(!active)
      {
        logAttempt(license, account, hwid, "LICENSE_DISABLED");
        return deny("LICENSE_DISABLED");
      }

      const today = new Date();

      if(today > new Date(expiration))
      {
        logAttempt(license, account, hwid, "LICENSE_EXPIRED");
        return deny("LICENSE_EXPIRED");
      }

      if(currentHWID === "")
      {
        sheet
          .getRange(i + 1, COL_HWID)
          .setValue(hwid);
      }
      else if(currentHWID !== hwid)
      {
        logAttempt(license, account, hwid, "HWID_MISMATCH");
        return deny("HWID_MISMATCH");
      }

      if(accountNumber !== "" && accountNumber !== account)
      {
        logAttempt(license, account, hwid, "ACCOUNT_MISMATCH");
        return deny("ACCOUNT_MISMATCH");
      }

      sheet
        .getRange(i + 1, COL_LAST_LOGIN)
        .setValue(new Date());

      sheet
        .getRange(i + 1, COL_LAST_VERSION)
        .setValue(version);

      logAttempt(license, account, hwid, "SUCCESS");

      return jsonResponse({
        success:true,
        status:"ACTIVE",
        message:"LICENSE_VALID",
        license:license,
        account:account,
        expiresAt:formatDateOnly(expiration)
      });
    }
  }

  logAttempt(license, account, hwid, "LICENSE_NOT_FOUND");
  return deny("LICENSE_NOT_FOUND");
}

//==============================================================//
//                    RATE LIMIT                                //
//==============================================================//
function isRateLimited(license)
{
  const cache = CacheService.getScriptCache();
  const key = "rate_" + license;
  const last = cache.get(key);
  const now = Math.floor(Date.now() / 1000);

  if(last)
  {
    const diff = now - Number(last);

    if(diff < RATE_LIMIT_SECONDS)
      return true;
  }

  cache.put(key, String(now), RATE_LIMIT_SECONDS);

  return false;
}

//==============================================================//
//                    BLACKLIST CHECK                           //
//==============================================================//
function isBlacklisted(license, hwid)
{
  const sheet = getOrCreateSheet(
    BLACKLIST_SHEET,
    [
      "LICENSE_KEY",
      "HWID",
      "REASON",
      "DATE"
    ]
  );

  const rows = sheet.getDataRange().getValues();

  for(let i = 1; i < rows.length; i++)
  {
    const rowLicense = sanitize(rows[i][0]);
    const rowHWID = sanitize(rows[i][1]);

    const licenseBlocked = license !== "" && rowLicense !== "" && rowLicense === license;
    const hwidBlocked = hwid !== "" && rowHWID !== "" && rowHWID === hwid;

    if(licenseBlocked || hwidBlocked)
      return true;
  }

  return false;
}

//==============================================================//
//                    HMAC SHA256                               //
//==============================================================//
function generateHmac(message)
{
  const signature =
    Utilities.computeHmacSha256Signature(
      message,
      API_SECRET
    );

  return signature
    .map(function(byte)
    {
      const v = byte < 0 ? byte + 256 : byte;

      return (
        "0" +
        v.toString(16)
      ).slice(-2);
    })
    .join("");
}

//==============================================================//
//                    LOGS                                      //
//==============================================================//
function logAttempt(license, account, hwid, result)
{
  const sheet = getOrCreateSheet(
    LOGS_SHEET,
    [
      "DATE",
      "LICENSE_KEY",
      "MT5_ACCOUNT",
      "HWID",
      "RESULT"
    ]
  );

  sheet.appendRow([
    new Date(),
    license,
    account,
    hwid,
    result
  ]);
}

//==============================================================//
//                    HELPERS                                   //
//==============================================================//
function getLicensesSheet()
{
  return getOrCreateSheet(
    LICENSES_SHEET,
    [
      "LICENSE_KEY",
      "MT5_ACCOUNT",
      "HWID",
      "PLAN",
      "ACTIVE",
      "EXPIRES_AT",
      "MAX_LOTS",
      "ALLOWED_SYMBOLS",
      "ALLOWED_TIMEFRAMES",
      "LAST_IP",
      "LAST_LOGIN",
      "LAST_VERSION",
      "NOTES"
    ]
  );
}

function getTradesSheet()
{
  return getOrCreateSheet(
    TRADES_SHEET,
    [
      "DATE",
      "MT5_ACCOUNT",
      "LICENSE_KEY",
      "SYMBOL",
      "TYPE",
      "VOLUME",
      "OPEN_PRICE",
      "CLOSE_PRICE",
      "PROFIT",
      "COMMISSION",
      "SWAP",
      "NET_PROFIT",
      "RESULT",
      "DEAL_TICKET",
      "POSITION_ID",
      "MAGIC",
      "BOT",
      "VERSION",
      "CLOSE_REASON"
    ]
  );
}

function getOrCreateSheet(name, headers)
{
  const spreadsheet = SpreadsheetApp.openById(SHEET_ID);
  let sheet = spreadsheet.getSheetByName(name);

  if(!sheet)
    sheet = spreadsheet.insertSheet(name);

  if(sheet.getLastRow() === 0)
    sheet.appendRow(headers);

  return sheet;
}

function findLicenseRow(licenseKey)
{
  const sheet = getLicensesSheet();
  const rows = sheet.getDataRange().getValues();

  for(let i = 1; i < rows.length; i++)
  {
    if(sanitize(rows[i][COL_LICENSE_KEY - 1]) === licenseKey)
      return i + 1;
  }

  return -1;
}

function findTradeByTicket(ticket)
{
  const sheet = getTradesSheet();
  const rows = sheet.getDataRange().getValues();
  const target = sanitize(ticket);

  for(let i = 1; i < rows.length; i++)
  {
    if(sanitize(rows[i][13]) === target)
      return i + 1;
  }

  return -1;
}

function getLicenseKeyByAccount(account)
{
  const sheet = getLicensesSheet();
  const rows = sheet.getDataRange().getValues();
  const target = sanitize(account);

  for(let i = 1; i < rows.length; i++)
  {
    if(sanitize(rows[i][COL_MT5_ACCOUNT - 1]) === target)
      return sanitize(rows[i][COL_LICENSE_KEY - 1]);
  }

  return "";
}

function isValidDataRow(sheet, rowNumber)
{
  return rowNumber >= 2 && rowNumber <= sheet.getLastRow();
}

function isTrue(value)
{
  return value === true || String(value).trim().toUpperCase() === "TRUE";
}

function formatDateOnly(value)
{
  if(!value)
    return "";

  const date = value instanceof Date ? value : new Date(value);

  if(isNaN(date.getTime()))
    return sanitize(value);

  return Utilities.formatDate(
    date,
    Session.getScriptTimeZone(),
    "yyyy-MM-dd"
  );
}

function formatDateTime(value)
{
  if(!value)
    return "";

  const date = value instanceof Date ? value : new Date(value);

  if(isNaN(date.getTime()))
    return sanitize(value);

  return Utilities.formatDate(
    date,
    Session.getScriptTimeZone(),
    "yyyy-MM-dd HH:mm"
  );
}

function parseDateValue(value)
{
  if(!value)
    return null;

  if(value instanceof Date)
    return value;

  const date = new Date(String(value).replace(" ", "T"));

  if(isNaN(date.getTime()))
    return null;

  return date;
}

function compareVersions(current, minimum)
{
  const currentParts =
    sanitize(current)
      .replace(/^v/i, "")
      .split(".")
      .map(Number);

  const minimumParts =
    sanitize(minimum)
      .replace(/^v/i, "")
      .split(".")
      .map(Number);

  const length = Math.max(
    currentParts.length,
    minimumParts.length
  );

  for(let i = 0; i < length; i++)
  {
    const a = currentParts[i] || 0;
    const b = minimumParts[i] || 0;

    if(a > b)
      return 1;

    if(a < b)
      return -1;
  }

  return 0;
}

//==============================================================//
//                    DENY                                      //
//==============================================================//
function deny(message)
{
  return jsonResponse({
    success:false,
    status:"DENIED",
    message:message
  });
}

//==============================================================//
//                    JSON RESPONSE                             //
//==============================================================//
function jsonResponse(obj)
{
  return ContentService
    .createTextOutput(
      JSON.stringify(obj)
    )
    .setMimeType(
      ContentService.MimeType.JSON
    );
}

//==============================================================//
//                    SANITIZE                                  //
//==============================================================//
function sanitize(value)
{
  if(value === undefined || value === null)
    return "";

  return String(value).trim();
}

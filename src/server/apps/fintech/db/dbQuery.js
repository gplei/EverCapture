/**
 * test query for quick test
 */
export const test = () => {
    return `
select l.id, date, l.description, l.amount, l.type, concat(ifnull(c.name, ''), '|', ifnull(sc.name, '')) category, l.note, l.account_from, l.account_to, l.source, l.owner
from txn_transactions l
left join txn_categories c on l.category_id=c.id
left join txn_categories sc on l.subcategory_id=sc.id and sc.parent_id=l.category_id
order by l.id desc`}
/**
 * transactions
 */
const year = 2025;
const n = 6;
const tranYearToDate = `WHERE txn_date >= DATE_FORMAT(CURDATE(), '%Y-01-01')  AND txn_date <= CURDATE()`;
const tranLastNMonth = `WHERE txn_date >= DATE_SUB(CURDATE(), INTERVAL ${n} MONTH)`;
const tranYear = `WHERE date >= '${year}-01-01' AND date <  '${year}-01-01'`;

export const getCategory = () => { return 'select id, name, parent_id from txn_categories where active=1'; }
export const getTransaction = () => {
    return `
select date, l.type, l.description, l.amount, concat(ifnull(c.name, ''), '|', ifnull(sc.name, '')) category, l.note, e.name trip, l.account_from, l.account_to, s.name source, l.owner, l.id
from txn_transactions l
left join txn_categories c on l.category_id=c.id
left join txn_categories sc on l.subcategory_id=sc.id and sc.parent_id=c.id
left join txn_trips e on e.id=l.trip_id
left join txn_sources s on s.id=l.source_id
where l.active=1
order by l.date desc
`}
export const getUncategorizedTrans = () => { return `select * from TXN_TRANSACTIONS where category_id is null or category_id = ''`; }
export const getTranDetailById = (id) => {
    return `
SELECT d.id, d.description, d.amount, concat(ifnull(c.name, ''), '|', ifnull(sc.name, '')) category
from txn_transaction_lines d
left join txn_categories c on c.id=d.category_id
left join txn_categories sc on sc.id=d.subcategory_id and sc.parent_id=d.category_id
where d.transaction_id = ?
`}
export const getTranSummary = () => {
    return `
select t.category, t.subcategory, sum(t.amount)  amount from (
select 
t.id,
t.date,
ifnull(tl.description, t.description) description,
ifnull(
if(t.source_id=6,-tl.amount,tl.amount),
if(t.source_id=6,-t.amount,t.amount)
) amount,
IF(tlc.name IS NULL && tc.name!='<split>', tc.name, tlc.name) category, 
ifnull(tlsc.name, tsc.name) subcategory
from txn_transactions t
left join txn_transaction_lines tl on t.id=tl.transaction_id
left join txn_categories tc on tc.id=t.category_id
left join txn_categories tlc on tlc.id=tl.category_id
left join txn_categories tsc on tsc.id=t.subcategory_id and tsc.parent_id=tc.id
left join txn_categories tlsc on tlsc.id=tl.subcategory_id and tlsc.parent_id=tlc.id
where t.type='expense' and t.active=1 and t.date >= ? and t.date <= ?
) t
group by t.category, t.subcategory 
order by t.category, t.subcategory
`}
export const addTranDetail = () => { return `INSERT INTO txn_transaction_lines (transaction_id, description, amount, category_id, subcategory_id) VALUES (?, ?, ?, ?, ?)`; }
export const updateTranCategoryByIds = (idCount) => {
    const placeholders = new Array(Math.max(0, Number(idCount) || 0)).fill('?').join(', ');
    return `UPDATE TXN_TRANSACTIONS SET category_id = ?, subcategory_id = ? WHERE id IN (${placeholders})`;
}
export const addTxnCategoryKeyword = () => {
    return `
        INSERT INTO txn_category_keyword (
            category_id,
            keyword,
            priority,
            match_type,
            active
        ) VALUES (?, ?, ?, ?, ?)
    `;
}
export const updateTxnCategoryKeyword = () => {
    return `
        UPDATE txn_category_keyword
        SET category_id = ?,
            keyword = ?,
            priority = ?,
            match_type = ?,
            active = ?,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
    `;
}
export const updateTranTripFromTrips = (tripName) => {`
UPDATE txn_transactions tn
JOIN txn_trips tr
ON tn.date >= tr.start_date
AND tn.date <= tr.end_date
SET tn.trip_id = tr.id
WHERE tn.type = 'expense'
AND tr.name = ?;
`}

/**
 * stocks
 */
const allTrade_ = `select t.id, trade_date, s.symbol, a.account_name, trade_type, share, t.price, t.lot, total, account_id, symbol_id 
from trade_log t, trade_account a, trade_symbol s 
where t.symbol_id=s.id and a.id=t.account_id 
order by symbol, trade_date, trade_type;
`;
const allTrade = `
    SELECT 
    s.symbol,
    t.trade_date,
    t.trade_type,   
    t.share,
    t.price,
    t.total,
    t.lot,
    '' as allocation,
    s.asset_type,
    a.account_name as account,
    inst.name AS institution,
    inst.id AS institution_id,
    t.id,
    t.account_id,
    t.symbol_id
FROM trade_log t
LEFT JOIN trade_account a 
    ON a.id = t.account_id
LEFT JOIN trade_symbol s 
    ON s.id = t.symbol_id
LEFT JOIN trade_institutions inst 
    ON inst.id = a.institution_id
ORDER BY t.trade_date desc, s.symbol, t.trade_type;`;

export const addInstitution = () => `INSERT INTO trade_institutions (name, type) VALUES (?, ?)`;
export const addSymbol = () => `INSERT INTO trade_symbol (symbol, company_name, asset_type) VALUES (?, ?, ?)`;
export const addTrade_ = () => `
INSERT INTO trade_log (trade_date, account_id, symbol_id, trade_type, share, price, lot) VALUES (?, ?, ?, ?, ?, ?, ?)
`;
export const addTrade = () => `
INSERT INTO trade_log (
    trade_date,
    account_id,
    institution_id,
    symbol_id,
    trade_type,
    share,
    price,
    lot
)
SELECT
    ?,                      -- trade_date
    a.id,                  -- account_id
    a.institution_id,      -- institution_id
    ?, ?, ?, ?,            -- symbol_id, trade_type, share, price
    (
        SELECT COALESCE(MAX(lot), 0) + 1
        FROM trade_log t
        WHERE t.account_id = a.id
    )
FROM trade_account a
WHERE a.id = ?;
`
export const getAvailableBuyLots = () => `
SELECT 
    b.id AS buy_id,
    b.trade_date,
    b.lot,
    b.share,
    b.price,
    b.account_id,
    b.symbol_id,
    COALESCE(SUM(m.matched_share), 0) AS matched_share,
    b.share - COALESCE(SUM(m.matched_share), 0) AS remaining_share
FROM trade_log b
LEFT JOIN trade_match m 
    ON m.buy_trade_id = b.id
WHERE b.trade_type = 'BUY'
  AND b.account_id = ?
  AND b.symbol_id = ?
GROUP BY b.id, b.trade_date, b.lot, b.share, b.price, b.account_id, b.symbol_id
HAVING remaining_share > 0
ORDER BY b.trade_date, b.lot;
`;
export const getSellMatchSummary = () => `
SELECT 
    s.id AS sell_id,
    s.trade_date,
    s.lot,
    s.share,
    s.price,
    COALESCE(SUM(m.matched_share), 0) AS matched_share,
    s.share - COALESCE(SUM(m.matched_share), 0) AS remaining_share
FROM trade_log s
LEFT JOIN trade_match m 
    ON m.sell_trade_id = s.id
WHERE s.trade_type = 'SELL'
  AND s.id = ?
GROUP BY s.id, s.trade_date, s.lot, s.share, s.price;
`;
export const addTradeMatch = () => `
INSERT INTO trade_match (buy_trade_id, sell_trade_id, matched_share)
VALUES (?, ?, ?)
`;
export const showRemainingLot = () => `
SELECT 
    b.id AS buy_id,
    b.share - COALESCE(SUM(m.matched_share), 0) AS remaining
FROM trade_log b
LEFT JOIN trade_match m 
    ON m.buy_trade_id = b.id
WHERE b.trade_type = 'BUY'
GROUP BY b.id, b.share;
`;
export const getTrade = () => { return allTrade; }
export const updatePrice = () => { return `UPDATE trade_symbol SET price = ?, previous_price=? WHERE symbol = ?`; }
export const addAccount = () => { return `INSERT INTO trade_account (institution_id, account_name) VALUES (?, ?)`; }
export const getAccount = () => `
select a.id, a.account_name account, i.name institute, a.institution_id
from trade_account a, trade_institutions i 
where a.institution_id=i.id
order by i.name, a.account_name
`;
export const getAccountBalanceByDate = (date /* yyyy-mm-dd */) => `
SELECT 
    a.account_name account,
    i.name institute,
    b.date,
    b.total_balance
FROM trade_account a
left join trade_institutions i on i.id=a.institution_id
LEFT JOIN trade_account_balances b
    ON b.account_id = a.id
    AND b.date = (
        SELECT MAX(bb.date)
        FROM trade_account_balances bb
        WHERE bb.account_id = a.id
          AND bb.date <= CURDATE()
    )
    order by i.name desc, a.account_name
`;

// staging    
export const getCitiTransaction = () => { return 'SELECT * FROM transaction_city'; }

/**
 * Common queries for CRUD one table
 */
export const getTable = (table) => { return `SELECT * FROM ${table}`; } // (${columns.join(',')})
export const addTable = (table) => { return `INSERT INTO ${table} (id) values (NULL)`; }
export const updateTable = (table, column) => { return `UPDATE ${table} SET ${column} = ? WHERE id = ?`; }
export const deleteTable = (table) => { return `DELETE FROM ${table} WHERE id=?`; }

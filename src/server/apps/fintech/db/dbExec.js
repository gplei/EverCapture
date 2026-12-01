import { createPool } from 'mysql2';
import { mysqlFintech } from './config.js';
import * as dbQuery from './dbQuery.js';
import * as parExec from '../../../db/dbExec.js';
import { logger } from '../../../logger.js';
import fs from 'fs';
import path from 'path';
import csv from 'csv-parser';
import { start } from 'repl';
/**
 * common
 */
let dbHD = null;
let connCnt = 0;
const getDB = () => {
    if (dbHD === null) {
        dbHD = createPool(mysqlFintech);
        connCnt++;
        logger.logInfo(`dbConn count ${connCnt}`);
    } else {
        //        logger.logInfo(`reuse dbConn`);
    }
    return dbHD;
}
const execSql = async (name, sql, sqlParams) => {
    execLog(name, sql, sqlParams);
    return await parExec.execSql(name, sql, sqlParams, getDB());
}
export const execLog = (name, sql, sqlParams) => {
    logger.logDebug(`
========== ${name} ==========
sql: ${sql}
params: ${sqlParams && sqlParams.length > 0 ? sqlParams : 'no params'}
`);
}

/**
 * pure  sql
 */
export const getSqlResult = async (sql) => {
    return await execSql('getSqlResult', sql);
}

/**
 * transaction
*/
export const getCategory = async () => {
    return await execSql('getCategory', dbQuery.getCategory());
}
export const getTransaction = async (id) => {
    return await execSql('getTransaction', dbQuery.getTransaction(), [id]);
}
export const getUncategorizedTrans = async (id) => {
    return await execSql('getUncategorizedTrans', dbQuery.getUncategorizedTrans(), [id]);
}
export const addTransaction = async () => {
    return await execSql('addTransaction', dbQuery.addTransaction());
}
export const getTranDetailById = async (id) => {
    return await execSql('getTranDetailById', dbQuery.getTranDetailById(), [id]);
}
export const getTranSummary = async (startDate, endDate) => {
    return await execSql('getTranSummary', dbQuery.getTranSummary(), [startDate, endDate]);
}
export const addTranDetail = async (transaction_id, description, amount, category_id, subcategory_id) => {
    return await execSql('addTranDetail', dbQuery.addTranDetail(), [transaction_id, description, amount, category_id, subcategory_id]);
}
export const updateTranCategoryByIds = async (catId, subcatId, ids) => {
    if (ids.length === 0) {
        return { affectedRows: 0 };
    }
    return await execSql('updateCategoryByIds', dbQuery.updateTranCategoryByIds(ids.length), [catId, subcatId, ...ids]);
}
export const addTxnCategoryKeyword = async (categoryId, keyword, priority, matchType, active) => {
    return await execSql(
        'addTxnCategoryKeyword',
        dbQuery.addTxnCategoryKeyword(),
        [categoryId, keyword, priority, matchType, active]
    );
}
export const updateTxnCategoryKeyword = async (id, categoryId, keyword, priority, matchType, active) => {
    return await execSql(
        'updateTxnCategoryKeyword',
        dbQuery.updateTxnCategoryKeyword(),
        [categoryId, keyword, priority, matchType, active, id]
    );
}
/**
 * stock
 */
export const getTrade = async () => {
    return await execSql('getTrade', dbQuery.getTrade());
}
export const addSymbol = async (symbol, company_name, asset_type) => {
    return await execSql('addSymbol', dbQuery.addSymbol(), [symbol, company_name, asset_type]);
}
export const addTrade = async (tradeDate, symbolId, tradeType, share, price, accountId) => {
    return await execSql('addTrade', dbQuery.addTrade(), [tradeDate, symbolId, tradeType, share, price, accountId]);
}
export const getAvailableBuyLots = async (accountId, symbolId) => {
    return await execSql('getAvailableBuyLots', dbQuery.getAvailableBuyLots(), [accountId, symbolId]);
}
export const getSellMatchSummary = async (sellId) => {
    return await execSql('getSellMatchSummary', dbQuery.getSellMatchSummary(), [sellId]);
}
export const addTradeMatch = async (buyId, sellId, matchedShare) => {
    return await execSql('addTradeMatch', dbQuery.addTradeMatch(), [buyId, sellId, matchedShare]);
}
export const updatePrice = async (symbol, price, previous_price) => {
    return await execSql('updatePrice', dbQuery.updatePrice(), [price, previous_price, symbol]);
}
export const addAccount = async (institutionId, account_name) => {
    return await execSql('addAccount', dbQuery.addAccount(), [institutionId, account_name]);
}
export const addInstitution = async (name, type) => {
    return await execSql('addInstitution', dbQuery.addInstitution(), [name, type]);
}
export const getAccount = async () => {
    return await execSql('getAccount', dbQuery.getAccount());
}
export const getAccountBalanceByDate = async (date) => {
    return await execSql('getAccount', dbQuery.getAccountBalanceByDate(), [date]);
}

/**
 * generic table
 */
export const getTable = async (table) => {
    return await execSql('getTable', dbQuery.getTable(table));
}
export const addTable = async (table) => {
    return await execSql('addTable', dbQuery.addTable(table), []);
}
export const updateTable = async (id, column, newValue, table) => {
    return await execSql('updateTable', dbQuery.updateTable(table, column), [newValue, id]);
}
export const deleteTable = async (id, table) => {
    return await execSql('deleteTable', dbQuery.deleteTable(table), [id]);
}

/**
 * 
 * @param {*} jobs 
 * 1. read csv file to get column and data
 * 2. create table if not exist with column from csv header
 * 3. import data to table
 * 4. move data to staging table with necessary conversion for later processing
 * @returns 
 */
export const stagingTransaction = async (sources) => {
    const results = [];
    const tnxStageTbl = 'txn_transactions_stg';
    await execSql('stagingTransaction', `truncate ${tnxStageTbl}`); // clear staging table before import
    for (const source of sources) {
        const job = source.name;
        const cnvtValues = source.cnvtValues; // array of expressions for value conversion, e.g. ["Date", "if(type='sale','expense','transfer')", "description", "amount", "note", "source_id", "owner"]
        const csvFile = `${job}.csv`;
        const tableName = job;

        const csvPath = path.join(
            process.cwd(),
            "docs",
            "apps",
            "finTech",
            'tranData',
            csvFile
        );

        if (!fs.existsSync(csvPath)) {
            results.push({
                job,
                status: "error",
                message: `CSV file not found: ${csvPath}`
            });
            continue;
        }

        try {
            // 1️⃣ Read first row to get headers
            const firstRow = await getFirstRow(csvPath);
            const columns = Object.keys(firstRow);

            // 2️⃣ Create table dynamically
            await createTableFromHeaders(tableName, columns);

            // 3️⃣ Read full data
            const data = await readCsv(csvPath);

            // 4️⃣ Import
            await importCsvToTable(tableName, columns, data);

            await insertToStagingTable(tableName, cnvtValues, tnxStageTbl); // move data to staging table for later processing

            results.push({
                job,
                status: "success",
                records: data.length
            });
        } catch (error) {
            results.push({
                job,
                status: "error",
                message: error.message
            });
        }
    }

    return results;
};

const readCsv = (csvPath) => {
    const rows = [];

    return new Promise((resolve, reject) => {
        fs.createReadStream(csvPath)
            .pipe(csv())
            .on("data", (row) => rows.push(row))
            .on("end", () => resolve(rows))
            .on("error", reject);
    });
};

const getFirstRow = (csvPath) => {
    return new Promise((resolve, reject) => {
        let resolved = false;

        fs.createReadStream(csvPath)
            .pipe(csv())
            .on("data", (row) => {
                if (!resolved) {
                    resolved = true;
                    resolve(row);
                }
            })
            .on("end", () => {
                if (!resolved) reject(new Error("Empty CSV"));
            })
            .on("error", reject);
    });
};

// import { dbQuery } from "./db"; // your DB wrapper

const createTableFromHeaders = async (tableName, columns) => {
    const colDefs = columns.map(col => {
        // basic type inference (you can improve later)
        return `\`${col}\` TEXT`;
    });

    await execSql('dropTableIfExists', `DROP TABLE IF EXISTS \`${tableName}\``);

    const sql = `
        CREATE TABLE IF NOT EXISTS \`${tableName}\` (
            ${colDefs.join(",\n")}
        )
    `;

    // await dbQuery.execute(sql);
    await execSql('createTableFromHeaders', sql);
};

export const importCsvToTable = async (tableName, columns, data) => {
    if (!data || data.length === 0) {
        throw new Error("No data to import");
    }

    const columnList = columns.map(c => `\`${c}\``).join(", ");
    const placeholders = columns.map(() => "?").join(", ");

    const sql = `
        INSERT INTO \`${tableName}\` (${columnList})
        VALUES (${placeholders})
    `;

    for (const row of data) {
        const values = columns.map(col => row[col]);
        await execSql('importCsvToTable', sql, values); // one row at a time
    }
};
export const batchImportCsvToTable = async (tableName, columns, data) => {
    if (!data || data.length === 0) {
        throw new Error("No data to import");
    }

    const placeholders = columns.map(() => "?").join(", ");
    const sql = `
        INSERT INTO \`${tableName}\` (${columns
            .map(c => `\`${c}\``)
            .join(", ")})
        VALUES (${placeholders})
    `;

    const values = data.map(row =>
        columns.map(col => row[col])
    );

    // single bulk insert
    // await dbQuery.query(sql, values);
    await execSql('importCsvToTable', sql, values);
};
export const insertToStagingTable = async (tableName, cnvtValues, tnxStageTbl) => {
    logger.logError(tableName);
    logger.logError(`cnvtValues: ${cnvtValues}`);
    const fmtDate = (date) => { return `STR_TO_DATE(\`${date}\`, '%m/%d/%Y')` };
    const arrValues = cnvtValues.split(',').map(v => v.trim());
    arrValues[0] = fmtDate(arrValues[0]);
    const insertSql = `
insert into ${tnxStageTbl} (date, type, description, amount, source_id, owner)
select ${arrValues.join(', ')} from ${tableName}
`;
    await execSql('insertToStagingTable', insertSql);
}
export const mergeStagingToTransaction = async () => {
    let sql = `
insert into txn_transactions (date, type, description, amount, source_id, owner)
select date, type, description, amount, source_id, owner from txn_transactions_stg
`;
    // merge only new transactions based on date, source_id and import_flag='Y'
    sql = `
INSERT INTO txn_transactions 
    (date, type, description, amount, source_id, owner)
SELECT 
    s.date,
    s.type,
    s.description,
    s.amount,
    s.source_id,
    s.owner
FROM txn_transactions_stg s
JOIN txn_sources ts 
    ON ts.id = s.source_id
WHERE s.date > ts.last_txn_date or imort_flag='Y'
`;
    await execSql('mergeStagingToTransaction', sql);

    // update last_txn_date in txn_sources based on the latest transaction date
    sql = `
UPDATE txn_sources ts
SET last_txn_date = (
    SELECT MAX(tt.date)
    FROM txn_transactions tt
    WHERE tt.source_id = ts.id
)
where staging_params is null or staging_params=''
`;
    await execSql('mergeStagingToTransaction', sql);

    // update last_merge_date in txn_transactions for newly merged transactions
    sql = `update txn_transactions t set last_merge_date = now() where last_merge_date is null`;
    await execSql('mergeStagingToTransaction', sql);

    // these code will be tested next time, but not now, because we don't have any new transactions to merge
}
/**
 * amex
 *   Description: AUTOPAY PAYMENT - THANK YOU => type=transfer, category=financial, subcategory=payment received
 *   Description: platinum * => category=finacial, subcategory=AMEX reward
 */
export const initialCategories = async () => {

}

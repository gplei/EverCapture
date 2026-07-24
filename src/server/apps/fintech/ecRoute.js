import express from 'express';
import * as ecController from './ecController.js';

const router = express.Router();

/*******************************************************************************
 * tranction
*/
router.post('/stagingTransaction', ecController.stagingTransaction);
router.post('/mergeStagingToTransaction', ecController.mergeStagingToTransaction);
router.get('/category', ecController.getCategory);
router.get('/transaction', ecController.getTransaction);
router.get('/uncategorizedTransaction', ecController.getUncategorizedTrans);
router.get('/tranDetail/:id', ecController.getTranDetailById);
router.post('/transaction', ecController.addTransaction);
router.get('/tranSummary', ecController.getTranSummary);
router.post('/tranDetail', ecController.addTranDetail);
router.put('/updateTranCategory', ecController.updateTranCategoryByIds);
router.post('/txnCategoryKeyword', ecController.addTxnCategoryKeyword);
router.put('/txnCategoryKeyword', ecController.updateTxnCategoryKeyword);

/**
 * stock
 */
router.get('/trade', ecController.getTrade);
router.get('/trade/buyLots', ecController.getAvailableBuyLots);
router.get('/trade/sellMatch/:id', ecController.getSellMatchSummary);
router.post('/trade/match', ecController.addTradeMatch);
// router.get('/symbol', ecController.getSymbol);
// router.get('/tradeSymbol/:symbol', ecController.getTradeBySymbol);
router.post('/symbol', ecController.addSymbol);
router.post('/trade', ecController.addTrade);
// router.post('/account', ecController.addAccount);
// router.get('/account', ecController.getAccount);
router.put('/price', ecController.updatePrice);
// router.put('/trade', ecController.updateTrade);
router.post('/institution', ecController.addInstitution);
router.get('/acctBalance/:date', ecController.getAccountBalanceByDate);
// table
router.get('/table/:table', ecController.getTable);
router.post('/table/:table', ecController.addTable);
router.put('/table', ecController.updateTable);
router.delete('/table/:id/:table', ecController.deleteTable);

export default router;

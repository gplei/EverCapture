import * as DataProvider from '../../../db/dataProvider';
import * as CommonUtil from '../../../common';
import * as AppCommonTable from '../../appCommon/commonTable';

//#region interface
interface Trade {
    id: number;
    account_id: number;
    symbol_id: number;
    asset_type: string;
    institution_id?: number;
    trade_date: string;
    trade_type: 'BUY' | 'SELL';
    share: number;
    price: number;
    lot: number;
    allocation?: string;
    total?: number;
    // extra property
    comment?: string;
    symbol?: string;
    account_name?: string;
    institute?: string;
}
interface Symbol {
    id: number;
    symbol: string;
    company_name: string;
    price: number;
    previous_price: number;
    asset_type: string;
}
interface Account {
    id: number;
    account_name: string;
    institute: string;
    institution_id?: number;
}
interface AccountBalance {
    id: number;
    account_id: number;
    total_balance?: number;
    market_value?: number;
    cash_balance?: number;
    cost_basis?: number;
    notes?: string;
}
interface TradeMatch {
    id: number;
    buy_trade_id: number;
    sell_trade_id: number;
    matched_share: number;
}

/** 
 *  unrealized summary for all symbols 
*/
interface allSummary {
    symbol: string;
    share?: number;
    price?: number;
    diff?: number;
    pct?: string;
    value: number;
    total_gain_loss: string;
    unrealized_gain_loss: string;
    realized_gain_loss: string;
    unrealized_cost_basis?: number;
    realized_cost_basis?: number;
    total_cost_basis?: number;
}
interface GainLossSummary {
    cost_basis: number;
    gain_loss: number;
    summary?: string; // gain_loss(pct)
}
/**
 * historical summary for one symbol
 */
interface SingleSummary {
    remaining_share: number;
    current_value: number;
    unrealized: GainLossSummary;
    realized: GainLossSummary;
    total: GainLossSummary;
}
//#endregion
//#region table and data
const ACCOUNT_TABLE = 'trade_account';
const ACCOUNT_BALANCE_TABLE = 'trade_account_balances';
const SYMBOL_TABLE = 'trade_symbol';
const TRADE_TABLE = 'trade_log';
const TRADE_MATCH_TABLE = 'trade_match';
const INSTITUTION_TABLE = 'TRADE_INSTITUTIONS';

interface Institution {
    id: number;
    [key: string]: any;
}

// data from table
let dataAccount: Account[];
let dataSymbol: Symbol[];
let dataTrade: Trade[];
let dataTradeMatch: TradeMatch[];
let dataAcctBalance: AccountBalance[];
let dataInstitution: Institution[];
let dataInstOptions: string[]; // institution name options for dropdown
let dataAssetType: string[];

//#endregion
let acctBalSumData: any;
let selectedSymbol: Symbol | undefined; // selected symbol object corresponding with dropdown

export const initStock = async () => {
    await initData();
    initElement();
}
const initData = async () => {
    dataAssetType = await AppCommonTable.getEnumValue('fintech', SYMBOL_TABLE, 'asset_type');
    dataInstOptions = await AppCommonTable.getEnumValue('fintech', INSTITUTION_TABLE, 'type');debugger;
    await fetchAndRenderAssetType();
    await fetchAccount();
    await fetchInstitution();
    await fetchSymbol();
    await fetchTrade();
    await fetchTradeMatch();
    await fetchAccountBalance((new Date()).toISOString().split('T')[0]);
}
//#region fetch
const fetchAndRenderAssetType = async (selectedValue?: string) => {
    const selAssetType = CommonUtil.getSelectElement('selAssetType');
    CommonUtil.populateSelect(selAssetType, CommonUtil.mapArrayToOption(dataAssetType));
    if (selectedValue !== undefined) {
        selAssetType.value = selectedValue;
    }
}
const fetchAccount = async () => {
    dataAccount = await AppCommonTable.getTable(ACCOUNT_TABLE);
}
const fetchInstitution = async () => {
    dataInstitution = await AppCommonTable.getTable(INSTITUTION_TABLE);
}
const fetchSymbol = async () => {
    dataSymbol = await AppCommonTable.getTable(SYMBOL_TABLE);
    dataSymbol = dataSymbol.sort((a, b) => a.symbol.localeCompare(b.symbol));
}
const fetchTrade = async () => {
    // dataTrade = await AppCommonTable.getTable(TRADE_TABLE);
    dataTrade = await DataProvider.fetchData('trade'); // need to use fetchData to get the joined data with symbol and account for summary calculation
}
const fetchTradeMatch = async () => {
    dataTradeMatch = await AppCommonTable.getTable(TRADE_MATCH_TABLE);
}
const fetchAccountBalance = async (date: string) => {
    dataAcctBalance = await AppCommonTable.getTable(ACCOUNT_BALANCE_TABLE);
    acctBalSumData = await DataProvider.fetchData(`acctBalance/${date}`);
}
//#endregion
const initElement = () => {
    const selInstitute = CommonUtil.getSelectElement('selInstitute');
    const selAccount = CommonUtil.getSelectElement('selAccount');
    const selSymbol = CommonUtil.getSelectElement('selSymbol');
    const selTradeInstitute = CommonUtil.getSelectElement('selTradeInstitute');
    const selTradeAccount = CommonUtil.getSelectElement('selTradeAccount');
    const selTradeSymbol = CommonUtil.getSelectElement('selTradeSymbol');
    const selSellTrade = CommonUtil.getSelectElement('selSellTrade');
    const spanSellRemaining = CommonUtil.getSpanElement('spanSellRemaining');
    const divBuyLots = CommonUtil.getDivElement('divBuyLots');
    const getInstitutionNameColumn = (): string => {
        if (!dataInstitution || dataInstitution.length === 0) return 'name';
        const columns = Object.keys(dataInstitution[0]);
        return columns.find(col => /name$/i.test(col) && col !== 'id')
            || columns.find(col => col !== 'id')
            || 'name';
    };
    const renderTradeAccountFilter = (institute: string = selTradeInstitute.value) => {
        const tradeAccounts = institute
            ? dataAccount.filter(account => account.institution_id === Number(institute))
            : dataAccount;

        CommonUtil.populateSelect(
            selTradeAccount,
            CommonUtil.mapObjectToOption(tradeAccounts as any, 'id', 'account_name')
        );

        if (selTradeAccount.value && !tradeAccounts.some(account => account.id === Number(selTradeAccount.value))) {
            selTradeAccount.value = '';
        }
    };
    const renderTradeManager = async () => {
        await fetchTrade();
        const allTrade = CommonUtil.getDivElement('allTrade');
        const selectedInstitute = selTradeInstitute.value;
        const selectedAccount = selTradeAccount.value;
        const selectedSymbol = selTradeSymbol.value;

        CommonUtil.populateSelect(selTradeInstitute, CommonUtil.mapObjectToOption(dataInstitution, 'id', 'name'));
        CommonUtil.populateSelect(selTradeSymbol, CommonUtil.mapObjectToOption(dataSymbol, 'id', 'symbol'));
        selTradeInstitute.value = selectedInstitute; renderTradeAccountFilter(selectedInstitute);
        selTradeAccount.value = selectedAccount;
        selTradeSymbol.value = selectedSymbol;

        const hasFilter = Boolean(selectedInstitute && selectedAccount && selectedSymbol);
        CommonUtil.showHideContainer('divAddTradeForm', !hasFilter);
        CommonUtil.showHideContainer('divTradeMatch', !hasFilter);

        const filteredTrade = dataTrade.filter(trade => {
            if (selectedInstitute && trade.institution_id !== Number(selectedInstitute)) return false;
            if (selectedAccount && trade.account_id !== Number(selectedAccount)) return false;
            if (selectedSymbol && trade.symbol_id !== Number(selectedSymbol)) return false;
            return true;
        });

        allTrade.innerHTML = "";
        renderTradeTable(allTrade, filteredTrade);
        renderSellTradeOptions(filteredTrade);
        await loadTradeMatchPanel();
    };
    const renderSelSymbol = (selSymbol: HTMLSelectElement) => {
        CommonUtil.populateSelect(selInstitute, CommonUtil.mapObjectToOption(dataInstitution, 'id', 'name'));
        CommonUtil.populateSelect(selAccount, CommonUtil.mapObjectToOption(dataAccount as any, 'id', 'account_name'));
        CommonUtil.populateSelect(selSymbol, CommonUtil.mapObjectToOption(dataSymbol, 'id', 'symbol'));
        selSymbol.value = '';
    }

    const renderSellTradeOptions = (filteredTrade: Trade[]) => {
        const sellTrades = filteredTrade.filter(trade => trade.trade_type === 'SELL');
        const options = sellTrades.map(trade => ({
            value: String(trade.id),
            textContent: `${trade.trade_date} | ${trade.symbol || ''} | ${trade.share || 0} @ ${trade.price || 0} | lot ${trade.lot}`
        }));
        CommonUtil.populateSelect(selSellTrade, options);
        if (!sellTrades.some(trade => String(trade.id) === selSellTrade.value)) {
            selSellTrade.value = '';
        }
    };

    const renderBuyLots = (buyLots: any[], sellRemaining: number) => {
        divBuyLots.innerHTML = '';
        if (!buyLots || buyLots.length === 0) {
            divBuyLots.innerHTML = '<div class="lightLabel">No available buy lots for this account and symbol.</div>';
            return;
        }

        const table = document.createElement('table');
        table.className = 'data-table';
        const header = document.createElement('thead');
        header.innerHTML = '<tr><th>Buy Lot</th><th>Date</th><th>Share</th><th>Remaining</th><th>Price</th><th>Match Share</th><th></th></tr>';
        table.appendChild(header);

        const body = document.createElement('tbody');
        buyLots.forEach(lot => {
            const row = document.createElement('tr');
            const input = document.createElement('input');
            input.type = 'number';
            input.min = '0.000001';
            input.step = '0.000001';
            input.value = String(lot.remaining_share || 0);
            input.style.width = '100px';

            const btn = document.createElement('button');
            btn.type = 'button';
            btn.textContent = 'Match';
            btn.addEventListener('click', async () => {
                const matchedShare = Number(input.value);
                if (isNaN(matchedShare) || matchedShare <= 0) {
                    DataProvider.showMessage('Enter a valid matched share');
                    return;
                }
                if (matchedShare > Number(lot.remaining_share)) {
                    DataProvider.showMessage('Match share exceeds remaining buy lot share');
                    return;
                }
                if (sellRemaining <= 0) {
                    DataProvider.showMessage('Selected SELL trade has no remaining share');
                    return;
                }
                if (matchedShare > sellRemaining) {
                    DataProvider.showMessage('Match share exceeds SELL trade remaining share');
                    return;
                }
                try {
                    await DataProvider.fetchData('trade/match', 'POST', {
                        buyId: lot.buy_id,
                        sellId: Number(selSellTrade.value),
                        matchedShare
                    });
                    await fetchTradeMatch();
                    await loadTradeMatchPanel();
                    await renderTradeManager();
                } catch (error) {
                    const err = error as Error;
                    DataProvider.showMessage(`Failed to save match: ${err.message}`);
                }
            });

            row.innerHTML = `
                <td>${lot.buy_id}</td>
                <td>${lot.trade_date}</td>
                <td>${lot.share}</td>
                <td>${lot.remaining_share}</td>
                <td>${lot.price}</td>
            `;
            const cell = document.createElement('td');
            cell.appendChild(input);
            const actionCell = document.createElement('td');
            actionCell.appendChild(btn);
            row.appendChild(cell);
            row.appendChild(actionCell);
            body.appendChild(row);
        });
        table.appendChild(body);
        divBuyLots.appendChild(table);
    };

    const loadTradeMatchPanel = async () => {
        if (!selTradeInstitute.value || !selTradeAccount.value || !selTradeSymbol.value) {
            CommonUtil.showHideContainer('divTradeMatch', true);
            divBuyLots.innerHTML = '';
            spanSellRemaining.textContent = '';
            return;
        }

        CommonUtil.showHideContainer('divTradeMatch', false);
        if (!selSellTrade.value) {
            CommonUtil.showHideContainer('divBuyLots', true);
            divBuyLots.innerHTML = '';
            spanSellRemaining.textContent = '';
            return;
        }

        CommonUtil.showHideContainer('divBuyLots', false);
        try {
            const sellSummary = await DataProvider.fetchData(`trade/sellMatch/${selSellTrade.value}`);
            const sellRemaining = sellSummary?.[0]?.remaining_share ?? 0;
            spanSellRemaining.textContent = `SELL remaining share: ${sellRemaining}`;
            const buyLots = await DataProvider.fetchData(`trade/buyLots?accountId=${selTradeAccount.value}&symbolId=${selTradeSymbol.value}`);
            renderBuyLots(buyLots, sellRemaining);
        } catch (error) {
            const err = error as Error;
            DataProvider.showMessage(`Failed to load matching data: ${err.message}`);
        }
    };

    selSellTrade.addEventListener('change', async () => {
        await loadTradeMatchPanel();
    });

    const initAccountSymbolManager = () => {
        const initManageType = () => {
            const selManageType = CommonUtil.getSelectElement('selManageType');
            CommonUtil.populateSelect(selManageType, CommonUtil.mapArrayToOption(['Institution', 'Account', 'Symbol', 'Trade']));
            CommonUtil.showHideContainer('divAccountManager', true);
            CommonUtil.showHideContainer('divInstitutionMgr', true);
            CommonUtil.showHideContainer('divSymbolMgr', true);
            CommonUtil.showHideContainer('divTradeMgr', true);
            selManageType.value = '';
            selManageType.addEventListener('change', async () => {
                if (selManageType.selectedIndex === 0) {
                    CommonUtil.showHideContainer('divAccountManager', true);
                    CommonUtil.showHideContainer('divInstitutionMgr', true);
                    CommonUtil.showHideContainer('divSymbolMgr', true);
                    CommonUtil.showHideContainer('divTradeMgr', true);
                    return;
                }

                const mode = selManageType.value;
                const isAccount = mode === 'Account';
                const isInstitution = mode === 'Institution';
                const isSymbol = mode === 'Symbol';
                const isTrade = mode === 'Trade';

                CommonUtil.showHideContainer('divAccountManager', !isAccount);
                CommonUtil.showHideContainer('divInstitutionMgr', !isInstitution);
                CommonUtil.showHideContainer('divSymbolMgr', !isSymbol);
                CommonUtil.showHideContainer('divTradeMgr', !isTrade);

                if (isTrade) {
                    await renderTradeManager();
                }
            });
        }
        const initAcctMgr = () => {
            // const selAccountInstituteFilter = CommonUtil.getSelectElement('selAccountInstituteFilter');
            const selInstituteMgr = CommonUtil.getSelectElement('selInstituteMgr');
            const selAccountMgr = CommonUtil.getSelectElement('selAccountMgr');
            const txtAccountMgr = CommonUtil.getInputElement('txtAccountMgr');
            const btnSaveAccount = CommonUtil.getButtonElement('btnSaveAccount');
            const accountMgrMessage = CommonUtil.getSpanElement('accountMgrMessage');
            const balanceMsg = CommonUtil.getSpanElement('balanceMsg');
            const dtBalence = CommonUtil.getInputElement('dtBalence');
            const divAccountBalance = CommonUtil.getDivElement('divAccountBalance');
            const divAccount = CommonUtil.getDivElement('divAccount');

            dtBalence.value = (new Date()).toISOString().split('T')[0];
            divAccount.appendChild(AppCommonTable.createTable(dataAccount));

            const renderAccountBalance = async (accountId: string | number) => {
                divAccountBalance.innerHTML = "";

                let dataBalance = dataAcctBalance.filter((x: any) => x.account_id === Number(accountId));
                if (!dataBalance || dataBalance.length === 0) {
                    divAccountBalance.innerHTML = "<span class='lightLabel'>No account balance data.</span>";
                    return;
                }

                const updateBalance = async (id: string, newValue: string, columnName: string) => {
                    await AppCommonTable.updateTable(ACCOUNT_BALANCE_TABLE, id, columnName, newValue)
                }

                divAccountBalance.appendChild(
                    AppCommonTable.createTable(dataBalance, {
                        table: {
                            onchange: updateBalance
                        },
                        column: [
                            { columnName: 'date', type: 'DATE' },
                            { columnName: 'total_balance', type: 'CURRENCY' },
                            { columnName: 'cost_basis', type: 'CURRENCY' },
                            { columnName: 'market_value', type: 'CURRENCY' },
                            { columnName: 'gain_loss', type: 'CURRENCY' },
                        ]
                    })
                );
            };
            const renderBalanceSummary = () => {
                divAccountBalance.innerHTML = '';
                divAccountBalance.appendChild(AppCommonTable.createTable(acctBalSumData));
                const total = acctBalSumData.reduce(
                    (sum: number, acc: any) => sum + (acc.total_balance ?? 0),
                    0
                );
                balanceMsg.textContent = `Total balance: ${CommonUtil.usdFormatter.format(total)} as of `;
            }

            const renderSelInstituteMgr = () => {
                CommonUtil.populateSelect(selInstituteMgr, CommonUtil.mapObjectToOption(dataInstitution, 'id', 'name'));
                selInstituteMgr.value = '';
            };

            // const renderSelAccountInstituteFilter = () => {
            //     const currentValue = selAccountInstituteFilter?.value ?? '';
            //     CommonUtil.populateSelect(selAccountInstituteFilter, CommonUtil.mapObjectToOption(dataInstitution, 'id', 'name'));
            //     selAccountInstituteFilter.value = currentValue;
            // };

            const renderSelAccountMgr = () => {
                const institutionNameColumn = getInstitutionNameColumn();
                const selectedInstituteId = selInstituteMgr?.value;
                let accounts = dataAccount;
                if (selectedInstituteId) {
                    const selectedInstitution = dataInstitution.find(inst => String(inst.id) === selectedInstituteId);
                    const selectedInstituteName = selectedInstitution ? selectedInstitution[institutionNameColumn] : '';
                    accounts = dataAccount.filter(account => account.institute === selectedInstituteName);
                }
                CommonUtil.populateSelect(selAccountMgr, CommonUtil.mapObjectToOption(accounts as any, 'id', 'account_name'));
                renderSelInstituteMgr();
            };

            // renderSelAccountInstituteFilter();
            renderSelInstituteMgr();
            // renderSelAccountMgr();
            selInstituteMgr.addEventListener('change', () => {
                renderSelAccountMgr();
                if (selAccountMgr.selectedIndex === 0) {
                    btnAddBalance.classList.add('hidden');
                    renderBalanceSummary();
                }
            });

            selAccountMgr.addEventListener('change', async () => {
                if (selAccountMgr.selectedIndex === 0) {
                    btnAddBalance.classList.add('hidden');
                    renderBalanceSummary();
                } else {
                    btnAddBalance.classList.remove('hidden');
                    balanceMsg.textContent = '';
                    const selected = selAccountMgr.selectedOptions[0]?.textContent ?? '';
                    txtAccountMgr.value = selAccountMgr.selectedIndex > 0 ? selected : '';
                    const account = dataAccount.find((x: any) => x.id === Number(selAccountMgr.value));
                    const institutionNameColumn = getInstitutionNameColumn();
                    const selectedInstitution = dataInstitution.find(inst => inst[institutionNameColumn] === account?.institute);
                    selInstituteMgr.value = selectedInstitution ? String(selectedInstitution.id) : '';
                    await renderAccountBalance(selAccountMgr.value);
                }
            });

            dtBalence.addEventListener('change', async () => {
                await fetchAccountBalance(dtBalence.value);
                renderBalanceSummary();
            })
            btnSaveAccount.addEventListener('click', async () => {
                // if (txtAccountMgr.classList.contains('hidden')) {
                //     txtAccountMgr.classList.remove('hidden');
                //     selInstituteMgr.classList.remove('hidden');
                //     return;
                // }
                const accountName = txtAccountMgr.value.trim();
                const instituteName = selInstituteMgr.selectedIndex > 0 ? selInstituteMgr.selectedOptions[0]?.textContent?.trim() : '';
                const institutionId = selInstituteMgr.selectedIndex > 0 ? selInstituteMgr.selectedOptions[0]?.value?.trim() : '';
                if (!accountName || !instituteName) {
                    if (accountMgrMessage) accountMgrMessage.textContent = 'Please enter account name/institute';
                    return;
                }

                if (selAccountMgr.selectedIndex === 0) {
                    await DataProvider.fetchData('account', 'POST', { account_name: accountName, institutionId });
                } else {
                    if (confirm(`Are you sure you want to update account_name to '${accountName}' and institute to '${instituteName}'?`)) {
                        await AppCommonTable.updateTable(ACCOUNT_TABLE, selAccountMgr.value, 'account_name', accountName);
                        await AppCommonTable.updateTable(ACCOUNT_TABLE, selAccountMgr.value, 'institution_id', institutionId);
                    }
                }
                await fetchAccount();
                await fetchInstitution();
                await fetchTrade();
                renderSelAccountMgr();

                const match = dataAccount.find(a => a.account_name === accountName);
                selAccountMgr.value = String(match?.id ?? '');
                if (accountMgrMessage) accountMgrMessage.textContent = 'Saved';
                await renderAccountBalance(selAccountMgr.value);

                // txtAccountMgr.classList.add('hidden');
                // selInstituteMgr.classList.add('hidden');

            });

            const btnAddBalance = CommonUtil.getButtonElement('btnAddBalance');
            const addAccountBalance = async () => {
                if (selAccountMgr.selectedIndex === 0) {
                    CommonUtil.showMessage('Select an account before add a record.');
                    return;
                }
                const id = await AppCommonTable.addTable(ACCOUNT_BALANCE_TABLE);
                AppCommonTable.updateTable(ACCOUNT_BALANCE_TABLE, id, 'account_id', selAccountMgr.value);
                await fetchAccountBalance(dtBalence.value);
                renderAccountBalance(selAccountMgr.value);
            }
            btnAddBalance.addEventListener('click', addAccountBalance);
            renderBalanceSummary();
        }
        const initSymbolMgr = () => {
            const txtSymbolCode = CommonUtil.getInputElement('txtSymbolCode');
            const txtCompanyName = CommonUtil.getInputElement('txtCompanyName');
            const selAssetTypeMgr = CommonUtil.getSelectElement('selAssetTypeMgr');
            const btnAddSymbol = CommonUtil.getButtonElement('btnAddSymbol');
            const divSymbol = CommonUtil.getDivElement('divSymbol');
            CommonUtil.populateSelect(selAssetTypeMgr, CommonUtil.mapArrayToOption(dataAssetType));
            const renderSymbolMgr = () => {
                divSymbol.innerHTML = "";

                const updateSymbol = async (id: string, newValue: string, column: string) => {
                    await AppCommonTable.updateTable(SYMBOL_TABLE, id, column, newValue);
                    await fetchSymbol();
                    renderSymbolMgr();
                };

                divSymbol.appendChild(AppCommonTable.createTable(dataSymbol,
                    {
                        table: {
                            onchange: updateSymbol
                        },
                        column: [
                            {
                                columnName: 'asset_type',
                                type: 'SELECT',
                                optionData: CommonUtil.mapArrayToOption(dataAssetType),
                                onSelChange: updateSymbol
                            }
                        ]
                    }
                ));
            };

            btnAddSymbol.addEventListener('click', async () => {
                const symbolCode = txtSymbolCode.value.trim();
                if (!symbolCode) {
                    return;
                }
                const companyName = txtCompanyName.value.trim() || symbolCode;
                const assetType = selAssetTypeMgr.value || 'Stock';
                await DataProvider.addSymbol(symbolCode.toUpperCase(), companyName, assetType);
                txtSymbolCode.value = '';
                txtCompanyName.value = '';
                await fetchSymbol();
                renderSymbolMgr();
                renderSelSymbol(selSymbol);
            });

            renderSymbolMgr();
        }
        const initInstitutionMgr = () => {
            const txtInstitutionName = CommonUtil.getInputElement('txtInstitutionName');
            const selInstitutionType = CommonUtil.getSelectElement('selInstitutionType');
            const btnSaveInstitution = CommonUtil.getButtonElement('btnSaveInstitution');
            const institutionMgrMessage = CommonUtil.getSpanElement('institutionMgrMessage');
            const divInstitutionList = CommonUtil.getDivElement('divInstitutionList');

            CommonUtil.populateSelect(selInstitutionType, CommonUtil.mapArrayToOption(dataInstOptions));
            const renderInstitutionMgr = () => {
                divInstitutionList.innerHTML = '';

                const updateInstitution = async (id: string, newValue: string, column: string) => {
                    await AppCommonTable.updateTable(INSTITUTION_TABLE, id, column, newValue);
                    await fetchInstitution();
                    renderInstitutionMgr();
                };

                const updateInstitutionSelect = async (id: string, newValue: string, column: string) => {
                    await AppCommonTable.updateTable(INSTITUTION_TABLE, id, column, newValue);
                    await fetchInstitution();
                    renderInstitutionMgr();
                };

                divInstitutionList.appendChild(AppCommonTable.createTable(dataInstitution,
                    {
                        table: {
                            onchange: updateInstitution
                        },
                        column: [
                            {
                                columnName: 'type',
                                type: 'SELECT',
                                optionData: CommonUtil.mapArrayToOption(dataInstOptions),
                                onSelChange: updateInstitutionSelect
                            }
                        ]
                    }
                ));
            };

            renderInstitutionMgr();

            btnSaveInstitution.addEventListener('click', async () => {
                const institutionName = txtInstitutionName.value.trim();
                const institutionType = selInstitutionType.value;
                if (!institutionName) {
                    if (institutionMgrMessage) institutionMgrMessage.textContent = 'Please enter institution name';
                    return;
                }
                if (!institutionType) {
                    if (institutionMgrMessage) institutionMgrMessage.textContent = 'Please select institution type';
                    return;
                }

                await DataProvider.addInstitution(institutionName, institutionType);
                await fetchInstitution();
                renderInstitutionMgr();
                if (institutionMgrMessage) institutionMgrMessage.textContent = 'Saved';
                txtInstitutionName.value = '';
                selInstitutionType.value = '';
            });
        }

        initManageType();
        initAcctMgr();
        initInstitutionMgr();
        initSymbolMgr();

        const selAssetType = CommonUtil.getSelectElement('selAssetType');
        const getFilteredAccounts = () => {
            const selectedInstituteId = selInstitute.value;
            return selectedInstituteId
                ? dataAccount.filter(account => account.institution_id === Number(selectedInstituteId))
                : dataAccount;
        };
        const getFilteredSymbols = () => {
            const selectedAssetType = selAssetType.value.trim().toLowerCase();
            const selectedInstituteId = selInstitute.value;
            const selectedAccountId = selAccount.value;
            const matchingTrades = dataTrade.filter(trade => {
                if (selectedAccountId && trade.account_id !== Number(selectedAccountId)) return false;
                if (!selectedAccountId && selectedInstituteId && trade.institution_id !== Number(selectedInstituteId)) return false;
                if (selectedAssetType && String(trade.asset_type ?? '').trim().toLowerCase() !== selectedAssetType) return false;
                return true;
            });
            const shouldLimitByTrade = Boolean(selectedAccountId || selectedInstituteId);
            const matchingSymbolIds = new Set(matchingTrades.map(trade => Number(trade.symbol_id)));

            return dataSymbol.filter(symbol => {
                if (selectedAssetType && String(symbol.asset_type ?? '').trim().toLowerCase() !== selectedAssetType) return false;
                if (shouldLimitByTrade && !matchingSymbolIds.has(Number(symbol.id))) return false;
                return true;
            });
        };
        const renderSummaryAccountOptions = () => {
            const accounts = getFilteredAccounts();
            CommonUtil.populateSelect(selAccount, CommonUtil.mapObjectToOption(accounts as any, 'id', 'account_name'));
            if (selAccount.value && !accounts.some(account => account.id === Number(selAccount.value))) {
                selAccount.value = '';
            }
        };
        const renderSummarySymbolOptions = () => {
            const symbols = getFilteredSymbols();
            CommonUtil.populateSelect(selSymbol, CommonUtil.mapObjectToOption(symbols as any, 'id', 'symbol', 'symbol'));
            if (selSymbol.value && !symbols.some(symbol => symbol.id === Number(selSymbol.value))) {
                selSymbol.value = '';
                selectedSymbol = undefined;
            }
        };
        const applySummaryFilters = async () => {
            await fetchTrade();
            const selectedAssetType = selAssetType.value.trim().toLowerCase();
            const selectedInstituteId = selInstitute.value;
            const selectedAccountId = selAccount.value;

            dataTrade = dataTrade.filter(trade => {
                if (selectedAccountId && trade.account_id !== Number(selectedAccountId)) return false;
                if (!selectedAccountId && selectedInstituteId && trade.institution_id !== Number(selectedInstituteId)) return false;
                if (selectedAssetType && String(trade.asset_type ?? '').trim().toLowerCase() !== selectedAssetType) return false;
                return true;
            });

            createAllSummary();
        };
        const clearSymbolSelection = () => {
            selectedSymbol = undefined;
            selSymbol.value = '';
            CommonUtil.getInputElement('txtCurrPrice').value = '';
            const yLink = CommonUtil.getAnchorElement('yLink');
            yLink.removeAttribute('href');
            yLink.innerHTML = '';
            CommonUtil.showHideContainer('btnUpdPrices', false);
        };
        const assetTypeChanged = async () => {
            renderSummarySymbolOptions();
            clearSymbolSelection();
            await applySummaryFilters();
        }
        selAssetType.addEventListener("change", async () => {
            await assetTypeChanged();
        })
        const instituteChanged = async () => {
            renderSummaryAccountOptions();
            selAccount.value = '';
            selAssetType.value = '';
            renderSummarySymbolOptions();
            clearSymbolSelection();
            await applySummaryFilters();
        }
        const accountChanged = async () => {
            const selectedAccountId = selAccount.value;
            const selectedAccount = dataAccount.find(account => account.id === Number(selectedAccountId));
            if (selectedAccount?.institution_id) {
                selInstitute.value = String(selectedAccount.institution_id);
            } else if (selectedAccountId) {
                selInstitute.value = '';
            }
            renderSummaryAccountOptions();
            selAccount.value = selectedAccountId;
            selAssetType.value = '';
            renderSummarySymbolOptions();
            clearSymbolSelection();
            await applySummaryFilters();
        }
        const symbolChanged = async () => {
            if (selSymbol.selectedIndex === 0) {
                CommonUtil.showHideContainer('btnUpdPrices', false);
                await applySummaryFilters();
            } else {
                CommonUtil.showHideContainer('btnUpdPrices', true);
                const currSymbol = selSymbol.selectedOptions[0].textContent!;
                selectedSymbol = dataSymbol.find(stock => stock.symbol === currSymbol);
                if (selectedSymbol && !selAssetType.value) {
                    selAssetType.value = selectedSymbol.asset_type;
                    renderSummarySymbolOptions();
                    selSymbol.value = String(selectedSymbol.id);
                }
                await applySummaryFilters();
                // fetch current price and update symbol table
                CommonUtil.getInputElement('txtCurrPrice').value = await DataProvider.getCurrentPrice(currSymbol);

                const yLink = CommonUtil.getAnchorElement('yLink');
                yLink.href = getYahooLink(currSymbol);
                yLink.innerHTML = currSymbol;

                if (selectedSymbol) createSingleSummary(selectedSymbol);
            }
        }
        document.getElementById('selAccount')?.addEventListener("change", async () => {
            await accountChanged()
        })
        document.getElementById('selInstitute')?.addEventListener("change", async () => {
            await instituteChanged()
        })
        document.getElementById('selSymbol')?.addEventListener("change", async () => {
            await symbolChanged()
        })
        selTradeInstitute.addEventListener('change', async () => {
            renderTradeAccountFilter();
            await renderTradeManager();
        });
        selTradeAccount.addEventListener('change', async () => {
            await renderTradeManager();
        });
        selTradeSymbol.addEventListener('change', async () => {
            await renderTradeManager();
        });
        const btnAddTrade = CommonUtil.getButtonElement('btnAddTrade');
        const dtTrade = CommonUtil.getInputElement('dtTrade');
        const selTradeType = CommonUtil.getSelectElement('selTradeType');
        const txtShare = CommonUtil.getInputElement('txtShare');
        const txtPrice = CommonUtil.getInputElement('txtPrice');

        // Set date to today
        dtTrade.value = (new Date()).toISOString().split('T')[0];
        dtTrade.addEventListener('change', () => {
            // Allow user to change the date
        });

        btnAddTrade.addEventListener('click', async () => {
            if (!selTradeInstitute.value || !selTradeAccount.value || !selTradeSymbol.value) {
                CommonUtil.showMessage('Please select institution, account, and symbol');
                return;
            }

            const share = Number(txtShare.value);
            const price = Number(txtPrice.value);

            if (!share || !price || share <= 0 || price <= 0) {
                CommonUtil.showMessage('Please enter valid share and price values');
                return;
            }

            const tradeData = {
                tradeDate: dtTrade.value,
                accountId: Number(selTradeAccount.value),
                symbolId: Number(selTradeSymbol.value),
                tradeType: selTradeType.value,
                share: share,
                price: price,
                lot: 0 // Will be calculated by the database
            };

            await DataProvider.fetchData('trade', 'POST', tradeData);

            // Clear form
            txtShare.value = '';
            txtPrice.value = '';
            dtTrade.value = (new Date()).toISOString().split('T')[0];
            selTradeType.value = 'BUY';

            await renderTradeManager();
        });
    };
    const initTradeSummary = () => {
        renderSelSymbol(selSymbol);

        document.getElementById('btnUsePrice')?.addEventListener("click", () => {
            const txtCurrPrice = CommonUtil.getInputElement('txtCurrPrice');
            if (selSymbol.selectedIndex === 0) {
                createAllSummary();
            } else {
                if (selectedSymbol) {
                    selectedSymbol.price = Number(txtCurrPrice.value) * 1
                    createSingleSummary(selectedSymbol);
                }
            }
        })
        const splitStock = () => {
            const splitSpec = CommonUtil.getInputElement('txtSplitRatio').value.split(':');
            const beforeShare = Number(splitSpec[0]);
            const afterShare = Number(splitSpec[1]);
            const spiltRatio = beforeShare / afterShare;

            for (let i = 0; i < remainingLots.length; i++) {
                const { trade_date, account_id, symbol_id, share, price, lot } = remainingLots[i];
                const tradeDate = new Date(trade_date).toISOString().split('T')[0];
                let dummyTrade = {
                    tradeDate,
                    accountId: account_id,
                    symbolId: symbol_id,
                    tradeType: 'SELL',
                    share,
                    price,
                    lot
                };
                DataProvider.fetchData('trade', 'POST', dummyTrade);
                dummyTrade.tradeType = "BUY";
                dummyTrade.share = share / spiltRatio;
                dummyTrade.price = price * spiltRatio;
                dummyTrade.lot += 100; // splitedd dummy trade
                DataProvider.fetchData('trade', 'POST', dummyTrade);
            }
        }
        document.getElementById('btnSplit')?.addEventListener("click", async () => {
            splitStock();
        })
        document.getElementById('btnUpdPrices')?.addEventListener("click", async () => {
            const txtCurrPrice = CommonUtil.getInputElement('txtCurrPrice');
            if (selSymbol.selectedIndex === 0) {
                DataProvider.showMessage("Fetching stock prices...");
                try {
                    const response = await DataProvider.updateAllPrices();
                    if (response?.failed && response.failed.length > 0) {
                        const failedMsg = response.failed.map((f: any) => `${f.symbol}: ${f.error}`).join(', ');
                        DataProvider.showMessage(`Updated with failures: ${failedMsg}`);
                    } else {
                        DataProvider.showMessage("All quotes are updated");
                    }
                    await fetchSymbol();
                    renderSelSymbol(selSymbol);
                    createAllSummary();
                } catch (error) {
                    const err = error as Error;
                    DataProvider.showMessage(`Failed to fetch prices: ${err.message}`);
                }
            } else {
                if (selectedSymbol) {
                    selectedSymbol.price = Number(txtCurrPrice.value) * 1
                    createSingleSummary(selectedSymbol);
                }
            }
        })
        createAllSummary();
    }

    initAccountSymbolManager();
    initTradeSummary();
}

// create all trade table
const renderTradeTable = (div: HTMLDivElement, tradeData: Trade[] = dataTrade) => {
    const symbolOptions = CommonUtil.mapObjectToOption(dataSymbol as any[], 'id', 'symbol');
    const accountOptions = CommonUtil.mapObjectToOption(dataAccount as any[], 'id', 'account_name', 'account');
    const getInstitutionNameColumn = (): string => {
        if (!dataInstitution || dataInstitution.length === 0) return 'name';
        const columns = Object.keys(dataInstitution[0]);
        return columns.find(col => /name$/i.test(col) && col !== 'id')
            || columns.find(col => col !== 'id')
            || 'name';
    };
    const institutionNameColumn = getInstitutionNameColumn();
    const instituteOptions = dataInstitution && dataInstitution.length > 0
        ? dataInstitution.map(item => ({ value: String(item.id), textContent: String(item[institutionNameColumn] ?? '') }))
        : [...new Set(dataAccount.map(account => account.institute).filter(Boolean))].sort().map(item => ({ value: item, textContent: item }));
    const refreshAllTradeTable = async () => {
        if (div.id !== 'allTrade') return;
        await fetchTrade();
        div.innerHTML = "";
        renderTradeTable(div);
    };
    const updateTrade = async (id: string, newValue: string, column: string) => {
        await AppCommonTable.updateTable(TRADE_TABLE, id, column, newValue, dataTrade);
        const trade = dataTrade.find(item => item.id === Number(id));
        if (trade) {
            (trade as any)[column] = newValue;
        }
    }
    const updateTradeSelection = async (id: string, newValue: string, column: string) => {
        const trade = dataTrade.find(item => item.id === Number(id));
        if (!trade) return;

        if (column === 'trade_type') {
            await updateTrade(id, newValue, column);
            await refreshAllTradeTable();
            return;
        }

        if (column === 'symbol') {
            await AppCommonTable.updateTable(TRADE_TABLE, id, 'symbol_id', newValue, dataTrade);
            const selectedSymbol = dataSymbol.find(item => item.id === Number(newValue));
            trade.symbol_id = Number(newValue);
            trade.symbol = selectedSymbol?.symbol ?? trade.symbol;
            await refreshAllTradeTable();
            return;
        }

        if (column === 'account') {
            const selectedAccount = dataAccount.find(item => String(item.id) === newValue);
            const accountId = selectedAccount ? String(selectedAccount.id) : newValue;
            await AppCommonTable.updateTable(TRADE_TABLE, id, 'account_id', accountId, dataTrade);
            if (selectedAccount) {
                trade.account_id = selectedAccount.id;
                trade.account_name = selectedAccount.account_name;
                (trade as any).institution_id = selectedAccount.institution_id;
                (trade as any).institute = selectedAccount.institute ?? (trade as any).institute;
            } else {
                trade.account_name = newValue;
            }
            await refreshAllTradeTable();
            return;
        }

        if (column === 'institute') {
            const selectedInstitution = dataInstitution.find(inst => String(inst.id) === newValue)
                || dataInstitution.find(inst => String(inst[institutionNameColumn]) === newValue);
            const institutionId = selectedInstitution ? String(selectedInstitution.id) : newValue;
            await AppCommonTable.updateTable(TRADE_TABLE, id, 'institution_id', institutionId, dataTrade);
            if (trade) {
                if (selectedInstitution) {
                    trade.institution_id = selectedInstitution.id;
                    trade.institute = String(selectedInstitution[institutionNameColumn] ?? '');
                } else {
                    trade.institute = newValue;
                }
            }
            await refreshAllTradeTable();
        }
    }
    const deleteTrade = async (id: string) => {
        await AppCommonTable.deleteTable(TRADE_TABLE, id);
    }
    const table = AppCommonTable.createTable(tradeData as any[],
        {
            table: {
                onchange: updateTrade,
                ondelete: deleteTrade,
                // onsplit: window.split,
                // spiltRatio: [20, 1],
                columnListToHide: ['account_id', 'symbol_id', 'lot']
            },
            column: [
                {
                    columnName: 'symbol',
                    type: 'SELECT',
                    optionData: symbolOptions,
                    onSelChange: updateTradeSelection
                },
                {
                    columnName: 'trade_type',
                    type: 'SELECT',
                    optionData: CommonUtil.mapArrayToOption(['-- Select Buy/Sell --', 'BUY', 'SELL']),
                    onSelChange: updateTradeSelection
                },
                {
                    columnName: 'account',
                    type: 'SELECT',
                    optionData: accountOptions,
                    onSelChange: updateTradeSelection
                }
            ]
        }
    );
    div.append(table);
    attachSellLotPopup(table, tradeData);
}

const attachSellLotPopup = (table: HTMLTableElement, tradeData: Trade[]) => {
    const headerCells = table.tHead?.rows[0]?.cells;
    if (!headerCells || headerCells.length === 0) return;

    const tradeTypeIndex = Array.from(headerCells).findIndex(th => th.textContent?.trim().toLowerCase() === 'trade type');
    if (tradeTypeIndex < 0) return;

    const rows = Array.from(table.tBodies[0]?.rows ?? []);
    rows.forEach((row, rowIndex) => {
        const trade = tradeData[rowIndex];
        if (!trade || String(trade.trade_type).toUpperCase() !== 'SELL') return;

        const sellCell = row.cells[tradeTypeIndex];
        if (!sellCell) return;
        sellCell.style.cursor = 'pointer';
        sellCell.title = 'Click to allocate this SELL trade by lot';
        sellCell.innerHTML = `<span style="text-decoration: underline; color: blue;">${sellCell.textContent}</span>`;
        sellCell.addEventListener('click', async (event) => {
            event.stopPropagation();
            closeLotPopup();
            await showSellLotPopup(trade, sellCell);
        });
    });
}

const closeLotPopup = () => {
    const existing = document.getElementById('sellLotPopup');
    if (existing) {
        existing.remove();
    }
}

const refreshCurrentTradeTable = async () => {
    const allTrade = CommonUtil.getDivElement('allTrade');
    const selTradeInstitute = CommonUtil.getSelectElement('selTradeInstitute');
    const selTradeAccount = CommonUtil.getSelectElement('selTradeAccount');
    const selTradeSymbol = CommonUtil.getSelectElement('selTradeSymbol');
    const selectedInstitute = selTradeInstitute.value;
    const selectedAccount = selTradeAccount.value;
    const selectedSymbol = selTradeSymbol.value;

    await fetchTrade();
    const filteredTrade = dataTrade.filter(trade => {
        if (selectedInstitute && trade.institution_id !== Number(selectedInstitute)) return false;
        if (selectedAccount && trade.account_id !== Number(selectedAccount)) return false;
        if (selectedSymbol && trade.symbol_id !== Number(selectedSymbol)) return false;
        return true;
    });

    allTrade.innerHTML = '';
    renderTradeTable(allTrade, filteredTrade);
};

const showSellLotPopup = async (trade: Trade, anchorCell: HTMLTableCellElement) => {
    const sellId = trade.id;
    const accountId = trade.account_id;
    const symbolId = trade.symbol_id;
    const sellShare = Number(trade.share ?? 0);

    try {
        await fetchTrade();
        await fetchTradeMatch();
    } catch (error) {
        const err = error as Error;
        DataProvider.showMessage(`Failed to load sell lot allocation: ${err.message}`);
        return;
    }

    const tradeTime = (item: Trade | undefined) => item?.trade_date ? new Date(item.trade_date).getTime() : 0;
    const compareTradeOrder = (left: Trade | undefined, right: Trade | undefined) => {
        const dateDiff = tradeTime(left) - tradeTime(right);
        if (dateDiff !== 0) return dateDiff;
        return Number(left?.id ?? 0) - Number(right?.id ?? 0);
    };
    const selectedSell = dataTrade.find(item => Number(item.id) === Number(sellId)) ?? trade;
    const sellById = new Map(
        dataTrade
            .filter(item => item.trade_type === 'SELL')
            .map(item => [Number(item.id), item])
    );
    const currentMatches = (dataTradeMatch ?? [])
        .filter(match => Number(match.sell_trade_id) === Number(sellId));
    const currentAllocatedShare = currentMatches.reduce((sum, match) => sum + Number(match.matched_share), 0);
    const remainingShare = sellShare - currentAllocatedShare;
    const allocationRows: {
        buyId: number;
        tradeDate: string;
        share: number;
        price: number;
        lot?: number;
        availableShare: number;
        currentAllocation: number;
    }[] = dataTrade
        .filter(item =>
            item.trade_type === 'BUY'
            && Number(item.account_id) === Number(accountId)
            && Number(item.symbol_id) === Number(symbolId)
            && compareTradeOrder(item, selectedSell) <= 0
        )
        .map(buyTrade => {
            const buyMatches = (dataTradeMatch ?? [])
                .filter(match => Number(match.buy_trade_id) === Number(buyTrade.id));
            const matchedBeforeThisSell = buyMatches.reduce((sum, match) => {
                const matchSell = sellById.get(Number(match.sell_trade_id));
                if (Number(match.sell_trade_id) !== Number(sellId) && compareTradeOrder(matchSell, selectedSell) < 0) {
                    return sum + Number(match.matched_share);
                }
                return sum;
            }, 0);
            const currentAllocation = buyMatches.reduce((sum, match) => {
                if (Number(match.sell_trade_id) === Number(sellId)) {
                    return sum + Number(match.matched_share);
                }
                return sum;
            }, 0);
            const maxShare = Math.max(0, Number(buyTrade.share) - matchedBeforeThisSell);
            return {
                buyId: Number(buyTrade.id),
                tradeDate: String(buyTrade.trade_date ?? ''),
                share: Number(buyTrade.share ?? 0),
                price: Number(buyTrade.price ?? 0),
                lot: Number(buyTrade.lot ?? 0),
                availableShare: Math.max(0, maxShare - currentAllocation),
                currentAllocation
            };
        })
        .filter(lot => lot.availableShare > 1e-6 || lot.currentAllocation > 1e-6)
        .sort((a, b) => a.tradeDate.localeCompare(b.tradeDate) || (a.lot ?? 0) - (b.lot ?? 0) || a.buyId - b.buyId);

    const trimLaterMatches = async (allocations: { buyId: number; matchedShare: number }[]) => {
        for (const allocation of allocations) {
            const buyTrade = dataTrade.find(item => Number(item.id) === Number(allocation.buyId));
            if (!buyTrade) continue;

            const matchedBeforeThisSell = (dataTradeMatch ?? []).reduce((sum, match) => {
                if (Number(match.buy_trade_id) !== Number(allocation.buyId)) return sum;
                const matchSell = sellById.get(Number(match.sell_trade_id));
                if (compareTradeOrder(matchSell, selectedSell) < 0) {
                    return sum + Number(match.matched_share);
                }
                return sum;
            }, 0);
            const laterMatches = (dataTradeMatch ?? [])
                .filter(match => {
                    const matchSell = sellById.get(Number(match.sell_trade_id));
                    return Number(match.buy_trade_id) === Number(allocation.buyId)
                        && Number(match.sell_trade_id) !== Number(sellId)
                        && compareTradeOrder(matchSell, selectedSell) > 0;
                })
                .sort((a, b) => compareTradeOrder(
                    sellById.get(Number(b.sell_trade_id)),
                    sellById.get(Number(a.sell_trade_id))
                ));
            const laterMatchedShare = laterMatches.reduce((sum, match) => sum + Number(match.matched_share), 0);
            const remainingForLaterSells = Math.max(0, Number(buyTrade.share) - matchedBeforeThisSell - allocation.matchedShare);
            let excessLaterShare = Math.max(0, laterMatchedShare - remainingForLaterSells);
            if (excessLaterShare <= 1e-6) continue;

            for (const laterMatch of laterMatches) {
                if (excessLaterShare <= 1e-6) break;

                const laterShare = Number(laterMatch.matched_share);
                if (laterShare <= excessLaterShare + 1e-6) {
                    await AppCommonTable.deleteTable(TRADE_MATCH_TABLE, String(laterMatch.id));
                    excessLaterShare -= laterShare;
                } else {
                    await AppCommonTable.updateTable(
                        TRADE_MATCH_TABLE,
                        String(laterMatch.id),
                        'matched_share',
                        laterShare - excessLaterShare
                    );
                    excessLaterShare = 0;
                }
            }
        }
    };

    const popup = document.createElement('div');
    popup.id = 'sellLotPopup';
    popup.style.position = 'absolute';
    popup.style.zIndex = '9999';
    popup.style.backgroundColor = 'white';
    popup.style.border = '1px solid #ccc';
    popup.style.boxShadow = '0 4px 12px rgba(0,0,0,.15)';
    popup.style.padding = '12px';
    popup.style.minWidth = '480px';
    popup.style.maxWidth = '560px';
    popup.style.maxHeight = '420px';
    popup.style.overflowY = 'auto';

    const rect = anchorCell.getBoundingClientRect();
    popup.style.left = `${window.scrollX + rect.right + 8}px`;
    popup.style.top = `${window.scrollY + rect.top}px`;

    const title = document.createElement('div');
    title.innerHTML = `<strong>Allocate SELL shares</strong><br/>Sell total: ${sellShare} | Allocated: ${currentAllocatedShare} | Unallocated: ${remainingShare}`;
    title.style.marginBottom = '8px';
    popup.appendChild(title);

    if (currentMatches.length > 0) {
        const allocatedDetail = document.createElement('div');
        allocatedDetail.style.marginBottom = '8px';
        allocatedDetail.innerHTML = `<strong>Allocated lots:</strong> ${currentMatches
            .map(match => `Buy ${match.buy_trade_id}: ${Number(match.matched_share)}`)
            .join(' | ')}`;
        popup.appendChild(allocatedDetail);
    }

    const notice = document.createElement('div');
    notice.id = 'sellLotPopupNotice';
    notice.style.color = 'red';
    notice.style.marginBottom = '8px';
    popup.appendChild(notice);

    const table = document.createElement('table');
    table.style.width = '100%';
    table.style.borderCollapse = 'collapse';
    table.innerHTML = `
        <thead>
            <tr>
                <th style="text-align:left;padding:4px;border-bottom:1px solid #ddd">Buy ID</th>
                <th style="text-align:left;padding:4px;border-bottom:1px solid #ddd">Date</th>
                <th style="text-align:right;padding:4px;border-bottom:1px solid #ddd">Share</th>
                <th style="text-align:right;padding:4px;border-bottom:1px solid #ddd">Available</th>
                <th style="text-align:right;padding:4px;border-bottom:1px solid #ddd">Allocated</th>
                <th style="text-align:right;padding:4px;border-bottom:1px solid #ddd">Price</th>
                <th style="text-align:right;padding:4px;border-bottom:1px solid #ddd">Allocate</th>
            </tr>
        </thead>
    `;
    const tbody = document.createElement('tbody');
    const allocationInputs: { input: HTMLInputElement; maxShare: number; buyId: number }[] = [];

    allocationRows.forEach(lot => {
        const maxShare = lot.availableShare + lot.currentAllocation;
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td style="padding:4px;border-bottom:1px solid #eee">${lot.buyId}</td>
            <td style="padding:4px;border-bottom:1px solid #eee">${lot.tradeDate.split("T")[0]}</td>
            <td style="padding:4px;border-bottom:1px solid #eee;text-align:right">${lot.share}</td>
            <td style="padding:4px;border-bottom:1px solid #eee;text-align:right">${lot.availableShare}</td>
            <td style="padding:4px;border-bottom:1px solid #eee;text-align:right">${lot.currentAllocation}</td>
            <td style="padding:4px;border-bottom:1px solid #eee;text-align:right">${lot.price}</td>
        `;
        const allocateCell = document.createElement('td');
        allocateCell.style.padding = '4px';
        allocateCell.style.borderBottom = '1px solid #eee';
        allocateCell.style.textAlign = 'right';
        const input = document.createElement('input');
        input.type = 'number';
        input.min = '0';
        input.step = '0.000001';
        input.value = String(lot.currentAllocation);
        input.style.width = '80px';
        allocateCell.appendChild(input);
        tr.appendChild(allocateCell);
        tbody.appendChild(tr);
        allocationInputs.push({ input, maxShare, buyId: lot.buyId });
    });

    if (allocationRows.length === 0) {
        const emptyRow = document.createElement('tr');
        emptyRow.innerHTML = `<td colspan="7" style="padding:8px;text-align:center">No allocated or available buy lots for this account and symbol.</td>`;
        tbody.appendChild(emptyRow);
    }

    table.appendChild(tbody);
    popup.appendChild(table);

    const summary = document.createElement('div');
    summary.style.marginTop = '8px';
    summary.innerHTML = `Total allocated: <span id="sellLotPopupTotal">${currentAllocatedShare}</span> / ${sellShare}`;
    popup.appendChild(summary);

    const actions = document.createElement('div');
    actions.style.display = 'flex';
    actions.style.justifyContent = 'space-between';
    actions.style.marginTop = '12px';

    const submitBtn = document.createElement('button');
    submitBtn.type = 'button';
    submitBtn.textContent = 'Submit Allocation';
    submitBtn.disabled = true;
    submitBtn.style.padding = '8px 12px';
    submitBtn.style.marginRight = '8px';

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.textContent = 'Close';
    closeBtn.style.padding = '8px 12px';

    actions.appendChild(closeBtn);
    actions.appendChild(submitBtn);
    popup.appendChild(actions);

    const updateAllocation = () => {
        const total = allocationInputs.reduce((sum, item) => {
            const value = Number(item.input.value) || 0;
            return sum + value;
        }, 0);
        const totalElem = popup.querySelector('#sellLotPopupTotal') as HTMLElement;
        if (totalElem) totalElem.textContent = total.toFixed(6);

        let error = '';
        if (total <= 0) {
            error = 'Enter allocation shares before submitting.';
        } else if (Math.abs(total - sellShare) > 1e-6) {
            error = `Allocated total must equal sell share (${sellShare}).`;
        }
        allocationInputs.forEach(item => {
            if (Number(item.input.value) > item.maxShare + 1e-6) {
                error = 'One or more allocation values exceed available buy lot share.';
            }
        });
        notice.textContent = error;
        submitBtn.disabled = Boolean(error);
    };

    allocationInputs.forEach(item => {
        item.input.addEventListener('input', updateAllocation);
    });

    submitBtn.addEventListener('click', async () => {
        const allocations = allocationInputs.map(item => ({
            buyId: item.buyId,
            matchedShare: Number(item.input.value) || 0
        })).filter(item => item.matchedShare > 0);
        const total = allocations.reduce((sum, item) => sum + item.matchedShare, 0);
        if (Math.abs(total - sellShare) > 1e-6) {
            notice.textContent = `Please allocate exactly ${sellShare} shares.`;
            return;
        }

        try {
            await Promise.all(currentMatches.map(match =>
                AppCommonTable.deleteTable(TRADE_MATCH_TABLE, String(match.id))
            ));
            await trimLaterMatches(allocations);
            await Promise.all(allocations.map(item =>
                DataProvider.fetchData('trade/match', 'POST', {
                    buyId: item.buyId,
                    sellId,
                    matchedShare: item.matchedShare
                })
            ));
            DataProvider.showMessage('Sell allocation saved.');
            await fetchTradeMatch();
            closeLotPopup();
            await refreshCurrentTradeTable();
        } catch (error) {
            const err = error as Error;
            notice.textContent = `Failed to save allocation: ${err.message}`;
        }
    });

    closeBtn.addEventListener('click', () => {
        closeLotPopup();
    });

    document.body.appendChild(popup);
    updateAllocation();
}

/**
 * show all remaining gain/loss and the summery as
 * Symbol, Share, Price, Value, Cost Basis, Gain Loss (Pct), Total Gain/Loss
 * And then total (assum all remaining share sold at current price)
 * remaining value
 * cost basis
 * gain/loss (pct) 
 */
const createAllSummary = async () => {
    const allSummary: allSummary[] = [];
    let totalCostBasis = 0, totalGainLoss = 0,
        unrealizedCostBasis = 0, unrealizedGainLoss = 0,
        realizedtotalCostBasis = 0, realizedGainLoss = 0,
        totalValue = 0;
    dataSymbol.forEach(symbol => {
        if (!dataTrade.find((trade: Trade) => trade.symbol_id === symbol.id)) {
            return
        }
        const singleSum = createSingleSummary(symbol, false);
        if (!singleSum) { return; }

        const diff = Number((symbol.price - symbol.previous_price).toFixed(2));
        const pct = convertPercent(symbol.price, diff);
        allSummary.push({
            symbol: `<a class="inlineButton" href="${getYahooLink(symbol.symbol)}" target="_blank">${symbol.symbol}</a>`,
            share: singleSum.remaining_share,
            price: symbol.price,
            diff,
            pct,
            value: singleSum.current_value,
            total_gain_loss: convertGainLossSummery(singleSum.total),
            unrealized_gain_loss: convertGainLossSummery(singleSum.unrealized),
            realized_gain_loss: convertGainLossSummery(singleSum.realized),
            unrealized_cost_basis: singleSum.unrealized.cost_basis,
            realized_cost_basis: singleSum.realized.cost_basis,
            total_cost_basis: singleSum.total.cost_basis,
        });
        totalValue += singleSum.current_value;
        unrealizedCostBasis += singleSum.unrealized.cost_basis;
        unrealizedGainLoss += singleSum.unrealized.gain_loss;
        realizedtotalCostBasis += singleSum.realized.cost_basis;
        realizedGainLoss += singleSum.realized.gain_loss;
        totalCostBasis += singleSum.total.cost_basis;
        totalGainLoss += singleSum.total.gain_loss;
    });
    const pct = convertPercent(totalCostBasis, totalGainLoss);
    const totalLine: allSummary = {
        symbol: 'Total',
        share: undefined,
        price: undefined,
        diff: undefined,
        pct: undefined,
        value: totalValue,
        total_gain_loss: convertGainLossSummery({ cost_basis: totalCostBasis, gain_loss: totalGainLoss }),
        unrealized_gain_loss: convertGainLossSummery({ cost_basis: unrealizedCostBasis, gain_loss: unrealizedGainLoss }),
        realized_gain_loss: convertGainLossSummery({ cost_basis: realizedtotalCostBasis, gain_loss: realizedGainLoss }),
        unrealized_cost_basis: unrealizedCostBasis,
        realized_cost_basis: realizedtotalCostBasis,
        total_cost_basis: totalCostBasis,
    };
    // Sort by symbol: shares > 0 first, then shares = 0 at the end
    const dataRows = allSummary.filter(row => row.symbol !== 'Total');
    const sortedRows = dataRows.sort((a, b) => {
        // First sort by whether share is 0: non-zero shares come first
        if ((a.share === 0) !== (b.share === 0)) {
            return (a.share === 0) ? 1 : -1;
        }
        // Then sort by symbol alphabetically
        const aSymbol = a.symbol.replace(/<[^>]*>/g, ''); // Remove HTML tags for comparison
        const bSymbol = b.symbol.replace(/<[^>]*>/g, '');
        return aSymbol.localeCompare(bSymbol);
    });
    sortedRows.unshift(totalLine);

    const stockSummaryDiv = CommonUtil.getElement('divStockSummary');
    stockSummaryDiv.innerHTML = "";
    stockSummaryDiv.appendChild(createH3('All Remaining Gain/Loss'));
    stockSummaryDiv.appendChild(AppCommonTable.createTable(sortedRows, {
        column: [
            { columnName: 'symbol', style: 'bold' },
            { columnName: 'pct', enableColor: true },
            { columnName: 'unrealized_gain_loss', enableColor: true },
            { columnName: 'realized_gain_loss', enableColor: true },
            { columnName: 'total_gain_loss', enableColor: true },
        ]
    }));
}

/**
 * Each lot of remaining shares' unrealized gain/loss and its percentage as 
 * share, purchase price, unrealized gain/loss (%)
 * 
 * Summary as
 * Total remaing share
 * Current value
 * Unrealized cost basis
 * Unrealized gain/loss (%)
 * Realized cost basis
 * Realized gain/loss (%)
 * Total gain/loss (%)
 *  
 * Raw trading history
 * 
 * @param {*} stock 
 */
let remainingLots: any[] = []; // remaining lots
const createSingleSummary = (symbol?: Symbol, display = true) => {
    CommonUtil.getElement('divStockSummary').innerHTML = "";
    if (!symbol) {
        return;
    }
    const sum: SingleSummary = {
        remaining_share: 0,
        current_value: 0,
        unrealized: { cost_basis: 0, gain_loss: 0, summary: "" },
        realized: { cost_basis: 0, gain_loss: 0, summary: "" },
        total: { cost_basis: 0, gain_loss: 0, summary: "" }
    };
    const trades = dataTrade.filter((item: Trade) => item.symbol_id === symbol.id).sort((a, b) => a.trade_date.localeCompare(b.trade_date));
    if (trades.length === 0) {
        return sum;
    }

    /**
     * 
     * @param {*} trade 
     * @returns trade + comment for cost basis
     */
    const buy = (trade: Trade, remainingLots: any[]): Trade => {
        remainingLots.push(structuredClone(trade));
        trade.comment = `Cost Basis: $${formatNumber(trade.share * trade.price)}`;
        return trade;
    }
    /**
     * 
     * Assume sell share is no more than a lot
     * Each buy has a unique lot number within the same symbol
     * Each Sell specifies sell from a buy lot.  
     * The sell share must be no more(or equal) than the share of the specified lot
     * Once the lot is sold, it will be removed from lots
     * 
     * @param {*} trade 
     * @returns trade + comment for realized gain/loss
     */
    const sellByLot_ = (trade: Trade, remainingLots: any[]): Trade => {
        let { share, price, lot } = trade;
        let lotCostBasis = 0;
        let lotGainLoss = 0;

        // find specified lot
        for (let i = 0; i < remainingLots.length; i++) {
            if (remainingLots[i].lot === lot) {
                remainingLots[i].share -= share;
                if (remainingLots[i].share < 0) { // * Assume sell share is no more than a lot
                    alert(`${trade.symbol}'s lot ${lot} does not have enough share to sell.  the sell share is ${share}`);
                }
                lotCostBasis = share * remainingLots[i].price;
                lotGainLoss = share * price - lotCostBasis;
                if (remainingLots[i].share === 0) {
                    remainingLots.splice(i, 1);
                }
                break;
            }
        }

        // Calculate realized gain/loss
        sum.realized.cost_basis += lotCostBasis;
        sum.realized.gain_loss += lotGainLoss;

        trade.comment = `Realized Gain/Loss: $${formatNumber(lotGainLoss)} (${convertPercent(lotCostBasis, lotGainLoss)})`;
        return trade;
    }
    const sellByLot = (trade: Trade, remainingLots: any[]): Trade => {
        const { share, price } = trade;
        const matches = (dataTradeMatch ?? [])
            .filter(match => Number(match.sell_trade_id) === Number(trade.id))
            .sort((a, b) => Number(a.id) - Number(b.id));

        if (matches.length === 0) {
            return sellByFIFO(trade, remainingLots);
        }

        const epsilon = 1e-6;
        let remainingSellShare = Number(share);
        let lotCostBasis = 0;
        let lotGainLoss = 0;
        trade.allocation = "";

        const consumeLot = (lotIndex: number, requestedShare: number, label: string) => {
            const buyLot = remainingLots[lotIndex];
            if (!buyLot || requestedShare <= epsilon || remainingSellShare <= epsilon) {
                return 0;
            }

            const matchedShare = Math.min(requestedShare, remainingSellShare, Number(buyLot.share));
            if (matchedShare <= epsilon) {
                return 0;
            }

            buyLot.share = Number(buyLot.share) - matchedShare;

            const costBasis = matchedShare * Number(buyLot.price);
            const gainLoss = matchedShare * Number(price) - costBasis;

            lotCostBasis += costBasis;
            lotGainLoss += gainLoss;
            remainingSellShare -= matchedShare;
            trade.allocation += `${label}: ${matchedShare}\n`;

            if (Math.abs(buyLot.share) <= epsilon) {
                remainingLots.splice(lotIndex, 1);
            }

            return matchedShare;
        };

        for (const match of matches) {
            const requestedShare = Number(match.matched_share);
            const lotIndex = remainingLots.findIndex(lotItem => Number(lotItem.id) === Number(match.buy_trade_id));
            if (lotIndex < 0) {
                alert(`Buy trade ${match.buy_trade_id} is not available for ${trade.symbol}'s sell trade ${trade.id}.`);
                continue;
            }

            const consumedShare = consumeLot(lotIndex, requestedShare, `Buy ${match.buy_trade_id}`);
            if (requestedShare - consumedShare > epsilon) {
                alert(
                    `Buy trade ${match.buy_trade_id} does not have enough remaining shares for ${trade.symbol}'s sell trade ${trade.id}.`
                );
            }
        }

        while (remainingSellShare > epsilon && remainingLots.length > 0) {
            const consumedShare = consumeLot(0, remainingSellShare, `FIFO fallback buy ${remainingLots[0].id}`);
            if (consumedShare <= epsilon) {
                remainingLots.shift();
            }
        }

        if (remainingSellShare > epsilon) {
            alert(
                `${trade.symbol}'s lots do not have enough shares to sell. Remaining unsold share: ${remainingSellShare}`
            );
        }

        // Calculate realized gain/loss
        sum.realized.cost_basis += lotCostBasis;
        sum.realized.gain_loss += lotGainLoss;

        trade.comment = `Gain/loss: ${convertGainLossSummery({ cost_basis: lotCostBasis, gain_loss: lotGainLoss })}`;
        // `Gain/Loss: $${formatNumber(lotGainLoss)} ` +
        // `(${convertPercent(lotCostBasis, lotGainLoss)})`;

        return trade;
    }
    const sellByFIFO = (trade: Trade, remainingLots: any[]): Trade => {
        let { share, price } = trade;

        let totalCostBasis = 0;
        let totalGainLoss = 0;

        let remainingToSell = share;

        // FIFO: consume from oldest lot first
        while (remainingToSell > 0 && remainingLots.length > 0) {
            const lot = remainingLots[0];

            const matched = Math.min(remainingToSell, lot.share);

            const costBasis = matched * lot.price;
            const gainLoss = matched * price - costBasis;

            totalCostBasis += costBasis;
            totalGainLoss += gainLoss;

            lot.share -= matched;
            remainingToSell -= matched;

            // remove empty lot
            if (lot.share === 0) {
                remainingLots.shift();
            }
        }

        // Optional safety check
        if (remainingToSell > 0) {
            alert(`${trade.symbol} does not have enough shares to sell ${share}`);
        }

        // accumulate realized
        sum.realized.cost_basis += totalCostBasis;
        sum.realized.gain_loss += totalGainLoss;

        trade.comment = `Realized Gain/Loss: $${formatNumber(totalGainLoss)} (${convertPercent(totalCostBasis, totalGainLoss)})`;

        return trade;
    };

    remainingLots = [];
    const currentPrice = Number(CommonUtil.getInputElement('txtCurrPrice').value) * 1;
    trades.forEach((t: any) => {
        const sell = symbol.symbol === 'BTC' ? sellByLot : sellByFIFO;
        t.trade_type === 'BUY' ? buy(t, remainingLots) : sell(t, remainingLots);
    });

    // calculate unrealized gain/loss
    remainingLots.forEach(t => {
        const { share, price } = t;
        sum.remaining_share += share;
        sum.current_value += share * (display ? currentPrice : symbol.price); // currentPrice is not valid when being called from createAllSummary
        sum.unrealized.cost_basis += share * price;
    });
    sum.unrealized.gain_loss = sum.current_value - sum.unrealized.cost_basis;
    sum.total.cost_basis = sum.realized.cost_basis + sum.unrealized.cost_basis;
    sum.total.gain_loss = sum.realized.gain_loss + sum.unrealized.gain_loss;
    convertGainLossSummery(sum.unrealized);
    convertGainLossSummery(sum.realized);
    convertGainLossSummery(sum.total);

    const displaySingleSummary = (singleSum: SingleSummary) => {
        const snakeToTitle = (str: string) => {
            // convert total_amount to Total Amount
            return str.replace(/_/g, " ").replace(/\b\w/g, c => c.toUpperCase());
        }

        const divStockSummary = CommonUtil.getElement('divStockSummary');
        divStockSummary.appendChild(createH3('Summary'));
        const sum = Object.entries(singleSum).map(([key, value]) => {
            const item = snakeToTitle(key);
            let gain_loss = (typeof value === "object") ?
                (value as GainLossSummary).summary :
                key.indexOf('share') !== -1 ? value : CommonUtil.usdFormatter.format(value);
            return { item, gain_loss };
        });
        divStockSummary.appendChild(AppCommonTable.createTable(sum));
    }
    const displayRemainingShares = (currentPrice: number, lots: any[]) => {
        const divStockSummary = CommonUtil.getElement('divStockSummary');
        divStockSummary.appendChild(createH3('Remaining share (FIFO)'));

        const remainingShareBySymbol = [];
        for (let lot of lots) {
            let lotValue = lot.share * currentPrice;
            let lotCost = lot.share * lot.price;
            let gainLoss = lotValue - lotCost;
            remainingShareBySymbol.push({
                share: lot.share,
                Purchase_price: `${formatNumber(lot.price)}`,
                Current_price: `${formatNumber(currentPrice)}`,
                Unrealized_Gain_Loss: `${CommonUtil.usdFormatter.format(gainLoss)} (${convertPercent(lotCost, gainLoss)})`
            }
            );
        }

        divStockSummary.appendChild(AppCommonTable.createTable(
            remainingShareBySymbol,
            {
                table: {
                    header: ['share', 'purchase price', 'current price', 'unrealized gain/loss'],
                }
            }
        ));
    }
    const displayTradeLog = (tradeDataBySymbol: Trade[]) => {
        const divStockSummary = CommonUtil.getDivElement('divStockSummary');
        divStockSummary.appendChild(createH3('Trading history'));
        renderTradeTable(divStockSummary, tradeDataBySymbol);
    }

    if (display) {
        displaySingleSummary(sum);
        displayRemainingShares(currentPrice, remainingLots);
        displayTradeLog(trades);
    }
    return sum;
}
//#region helper
const createH3 = (title: string) => {
    let fragment = document.createDocumentFragment();
    let h3Elem = document.createElement("h3");
    h3Elem.textContent = title;
    fragment.appendChild(h3Elem);
    return fragment;
}
const formatNumber = (amt: number) => {
    return amt?.toLocaleString();
};
const convertPercent = (base: number, gainLoss: number) => {
    return `${base === 0 ? 0 : (100 * gainLoss / base).toFixed(2)}%`;
}
const convertGainLossSummery = (gainLoss: GainLossSummary) => {
    const pct = gainLoss.cost_basis === 0 ? 0 : (100 * gainLoss.gain_loss / gainLoss.cost_basis).toFixed(2);
    gainLoss.summary = `${CommonUtil.usdFormatter.format(gainLoss.gain_loss)}(${pct}%)`;
    return gainLoss.summary
}
const getYahooLink = (symbol: string) => {
    return `https://finance.yahoo.com/quote/${symbol}/`;
}
//#endregion

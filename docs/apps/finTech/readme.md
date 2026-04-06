# FinTech transaction
Ledger type is 'expense', 'income', and 'transfer'
## from credit card perspective 2 types
- purchase is positive 'expense'
- return is negative 'expense'
- payment recieved is negative 'transfer'
## from bank perspective 3 types
- income is positive 'income' now
- purchase is negative 'expense'
- return is positive 'expense'
- income is positive 'expense' with category 'income' subCategory etc
- transfer in is positive 'transfer'
- transfer out is negative 'transfer'
# For each source
## amex & apple
- raw data
    - payment recieved is negative
    - return is negative, 
    - purchase is positive
    - aligned with rule above
- staging
    - keep sign
    - assign type as expense
- tagging
    - pick out payment recieved as transfer
- sql 
    - Date, 'expense', description, amount, 3, `card member`
    - Transaction Date, 'expense', description, `amount (usd)`, 5, `purchased by`
## chase
- raw data
    - payment recieved is positive
    - return is positive
    - purchase is negative
    - oposite to rule
- staging
    - flip amount sign
    - pick out payment recieved as transfer
- sql
    - transaction date, if(type='payment', 'transfer', 'expense'), description, if (type='payment', amount, -amount), 4, ''
## chase_chk
- raw data
    - credit is positive -> income
    - direct slip is positive -> income
    - debit is negative -> expense
- staging
    - Keep amount sign
- tagging
    - pick out transfer from both income and expense
- sql
    - posting date, if(details='debit', 'expense', 'income'), description, amount, 6, ''
## citi_costco & citi_dbl_cash
- raw data
    - debit and credit are two columns
    - debit is positive 
    - credit is negative including payment recieved
- staging
    - combine the two columns into one
    - keep sign
    - assign type as expense
- tagging
    - pick out payment recieved as transfer
- sql
    - date, 'expense', description, if(debit, debit, credit), 2, `member name`
    - date, 'expense', description, if(debit, debit, credit), 2, ``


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

## create keywords for cat/subcat
> CREATE TABLE txn_category_keyword (. 
>    id BIGINT AUTO_INCREMENT PRIMARY KEY,  
>    category_id BIGINT NOT NULL,  
>    keyword VARCHAR(255) NOT NULL,  
>    priority INT NOT NULL DEFAULT 0,  
>    match_type VARCHAR(20) NOT NULL DEFAULT 'contains',  
>    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,  
>    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
> );  
- this feature is to partial automate the batch update once new data is loaded.
- manage keywords
    - in manage option, select category
    - add keyword dropdown and keyword textbox, plus add/update keyword button
- how should it work on transaction batch update line,
    - select cat/subcat shows the mapping keywords
    - select a keyword shows transactions contain the keyword
    - click update to update cat/subcat
- prompt to impolement the feature
I have a table created as 
CREATE TABLE txn_category_keyword (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    category_id BIGINT NOT NULL,
    keyword VARCHAR(255) NOT NULL,
    priority INT NOT NULL DEFAULT 0,
    match_type VARCHAR(20) NOT NULL DEFAULT 'contains',
    active tinyint default 1,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);
implement route to add/update txn_category_keyword
    - add keyword dropdown and keyword textbox, plus add/update keyword button at the end of mange option category in transaction.html
    - implement so that after cat/subcat is selected, the keywords are loaded to dropdown.
    - add/update keyword button is to add/update the keyword(if selected).  use addtable/updatetable on table txn_category_keyword.  follow the patten in the code.
    - don't use the route you just created
    - in batch update line of transaction.html, add keyword dropdown and textbox, when check if cat has keyword, then check subcat.  populate keywords in dropdown.
    - when keyword dropdown selected, filter transaction based on keyword using existing method.
- # 07/24
    - in manage option->trip, onchange hook updateTrip, when column is amount, update the value as calculated from trip cost by providing the tripname to transaction filter.
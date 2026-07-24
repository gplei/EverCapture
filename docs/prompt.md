## 2026
From Codex best practices:

Treat prompt like a GitHub issue + spec
Include UI + data + rules + file paths
Break ambiguity or Codex will “invent architecture”
Codex performs best when it can clearly see inputs → outputs → constraints
### 04/03 Fri
in stagingTransaction, jobs is an array of string.  each string corresponding to a csv file and table name.  import each csv file into the corresponding table.
### 05/02 Sat
* Given a sell, auto-allocate matches from chosen lot” SQL or backend function
👉 or “compute current holdings per lot” query
* trade log table has a lot column.  When trade type is 'BUY', the column is a lot number.  When trade type is 'SELL', the column is a popup table which shows the remainging share of that symbol within the account which allows to specify sell shares from each lot that sums up to the total sell shares.  Validate the total share before sumbit.  Implement this ui in trademgr's trade table
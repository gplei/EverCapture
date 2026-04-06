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

# Workflow
## develope
- under ~/dev/ 
    - git commit ...
## publish
- under ~/master/ 
    - git merge dev
    - git push

# Tips
Deploy web code to //192.168.1.35/
    > sudo cp -r public/* /Library/WebServer/Documents

## Mac
### Keep express server running
- ~/everCapture > caffeinate -i node server.js
## md (markdown)
https://www.markdownguide.org/cheat-sheet/

To view md file, open the file and cmd+shift+v

## javascript
- CommonJS (CJS) using require
- ES Module (ESM) using import
## css
- npx sass crumb.scss crumb.css
- ~/public > npx sass --watch scss/:css/

## git
- local structure
    - ~/everCapture is from 'git clone https://github.com/gplei/everCapture everCapture'
        - it is connecting to a sqlite db which is initialized while running npm install
    - ~/myEverCapture is from 'git clone everCapture myEverCapture'
        - it is connecting to mysql for personal use.
        ~/public/personal/ contains files for develope use that's not part of the web app
    - Cloned old version at /Users/ping/work/oldEC/everCapture
- git clone remote
    - Remove github.log from local keychain
    - go to https://github.com/settings/tokens and click 'Generate new token'
    - Use the new token as password when prompted
- git log
    - % git log > gitLog.txt

## sql
- SQLite Schema

`CREATE TABLE users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT,
    email TEXT UNIQUE,
    created_at DATETIME
);`
- MySQL Schema

`CREATE TABLE users (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(255),
    email VARCHAR(255) UNIQUE,
    created_at TIMESTAMP
);`

### Database usage
- Use ./server/db/config.js to config database usage
- Use mysql as base and personal use, sqlite as backup or for portability
- create scrip that backport new data from sqlite to mysql

# Logs
## 2024
### 09/24
Get the name 'Ever Capture' by ChatGPT.
Created readme.md to outline the app on git.

### 11/19 Tue
Start to code the app.

### 11/21 Thu
first commit with a version without tag after couple days of coding.

### 12/05 Thu
Achieved a stable version.

pushed to github.

Created a dump from pinabc database as ./db/mysql/pinabc_20241205.sql.  This will be the last dump as pinabc is no longer update although it is still running on pigbox.

Database ever_capture contains Admin, Christine and WeiYuan data since it will be used only within family.  Admin is for test purpose.

Database ever_capture_all contains all data from the dump.  On the user table, there is a column active so that the app can show only the active users.

I have [
    {name: n1, tags: [a, b]},
    {name: n2, tags: [a, b]},
    {name: n3, tags: [a, c]}
]
want to save as [
    tag: b, names: [n1, n2],
    tag: c, names: [n3]
]

get all crumb id with tag 'Food'

## 2025

### 01/13
Here are some frequently used execCommand commands:

"bold": Toggles bold formatting.
"italic": Toggles italic formatting.
"underline": Toggles underline formatting.
"createLink": Creates a hyperlink (requires a URL value).
"insertImage": Inserts an image (requires a URL value).
"foreColor": Changes the text color (requires a color value).

## 2026
### 02/24
Move everCaptureTS to everCapture
initial file 256

### 03/26
Pushed to git.  New git evercapture


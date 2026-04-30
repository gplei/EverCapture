import util from 'util';

const LogLevel = {
    TRACE: 0,
    INFO: 1,
    DEBUG: 2,
    WARNING: 3,
    ERROR: 4,
    ALWAYS: 5
};

class Logger {
    constructor(level = LogLevel.ERROR) {
        this.logs = [];
        this.currentLevel = level;
    }

    shouldLog(level) {
        return level >= this.currentLevel;
    }

    log(level, ...messages) {
        if (this.shouldLog(level)) {
            const logEntry = this.formatLog(level, messages);
            this.outputLog(level, logEntry);
            this.logs.push(logEntry);
        }
    }

    logAlways(...messages) { this.log(LogLevel.ALWAYS, ...messages); }
    logTrace(...messages) { this.log(LogLevel.TRACE, ...messages); }
    logDebug(...messages) { this.log(LogLevel.DEBUG, ...messages); }
    logInfo(...messages) { this.log(LogLevel.INFO, ...messages); }
    logWarning(...messages) { this.log(LogLevel.WARNING, ...messages); }
    logError(...messages) { this.log(LogLevel.ERROR, ...messages); }

    formatLog(level, messages) {
        const levelName = Object.keys(LogLevel).find(key => LogLevel[key] === level);
        const formattedMessage = messages
            .map((message) => {
                if (message instanceof Error) {
                    return message.stack || message.message;
                }
                if (typeof message === 'string') {
                    return message;
                }
                return util.inspect(message, { depth: null, colors: false, breakLength: 120 });
            })
            .join(' ');

        return level === LogLevel.ALWAYS ? formattedMessage : `[${levelName}] ${formattedMessage}`;
    }

    outputLog(level, logEntry) {
        switch (level) {
            case LogLevel.TRACE:
            case LogLevel.DEBUG:
                console.debug(logEntry);
                break;
            case LogLevel.INFO:
                console.info(logEntry);
                break;
            case LogLevel.WARNING:
                console.warn(logEntry);
                break;
            case LogLevel.ERROR:
                console.error(logEntry);
                break;
            default:
                console.log(logEntry);
        }
    }

    getLogs() { return this.logs; }
    clearLogs() { this.logs = []; }
}

export const logger = new Logger(LogLevel.DEBUG);

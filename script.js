const display = document.getElementById('display');
const hint = document.getElementById('display-hint');
const modeKey = document.getElementById('mode-key');
const keypad = document.querySelector('.keypad');

let angleMode = 'DEG';
let lastAnswer = 0;

function tokenize(expression) {
    const tokens = [];
    const pattern = /\s*([0-9]+(?:\.[0-9]*)?|\.[0-9]+|[a-zA-Z]+|π|[()+\-*/%^])\s*/gy;
    let position = 0;

    while (position < expression.length) {
        pattern.lastIndex = position;
        const match = pattern.exec(expression);
        if (!match) {
            throw new Error('Invalid character');
        }
        tokens.push(match[1]);
        position = pattern.lastIndex;
    }

    return tokens;
}

function evaluateExpression(expression) {
    const tokens = tokenize(expression);
    let position = 0;

    function peek() {
        return tokens[position];
    }

    function consume(expected) {
        if (peek() !== expected) {
            throw new Error('Invalid expression');
        }
        position += 1;
    }

    function startsPrimary(token) {
        return token !== undefined &&
            (token === '(' || /^[0-9.]/.test(token) || /^[a-zA-Z]+$/.test(token) || token === 'π');
    }

    function parseExpression() {
        let value = parseTerm();

        while (peek() === '+' || peek() === '-') {
            const operator = tokens[position++];
            const right = parseTerm();
            value = operator === '+' ? value + right : value - right;
        }

        return value;
    }

    function parseTerm() {
        let value = parseUnary();

        while (peek() === '*' || peek() === '/' || peek() === '%') {
            const operator = tokens[position++];
            const right = parseUnary();
            if ((operator === '/' || operator === '%') && right === 0) {
                throw new Error('Cannot divide by zero');
            }
            if (operator === '*') value *= right;
            if (operator === '/') value /= right;
            if (operator === '%') value %= right;
        }

        while (startsPrimary(peek())) {
            value *= parseUnary();
        }
        return value;
    }

    function parseUnary() {
        if (peek() === '+') {
            position += 1;
            return parseUnary();
        }
        if (peek() === '-') {
            position += 1;
            return -parseUnary();
        }
        return parsePower();
    }

    function parsePower() {
        let value = parsePrimary();
        if (peek() === '^') {
            position += 1;
            value = Math.pow(value, parseUnary());
        }
        return value;
    }

    function parsePrimary() {
        const token = peek();
        if (token === undefined) {
            throw new Error('Incomplete expression');
        }

        if (token === '(') {
            position += 1;
            const value = parseExpression();
            consume(')');
            return value;
        }

        if (/^(?:[0-9]+(?:\.[0-9]*)?|\.[0-9]+)$/.test(token)) {
            position += 1;
            return Number(token);
        }

        if (token === 'π' || token === 'pi') {
            position += 1;
            return Math.PI;
        }
        if (token === 'e') {
            position += 1;
            return Math.E;
        }
        if (token === 'Ans') {
            position += 1;
            return lastAnswer;
        }

        if (/^(sin|cos|tan|log|ln|sqrt)$/.test(token)) {
            position += 1;
            consume('(');
            const argument = parseExpression();
            consume(')');
            if ((token === 'log' || token === 'ln') && argument <= 0) {
                throw new Error('Log requires a positive value');
            }
            if (token === 'sqrt' && argument < 0) {
                throw new Error('Square root requires a non-negative value');
            }
            if (token === 'sin' || token === 'cos' || token === 'tan') {
                const angle = angleMode === 'DEG' ? argument * Math.PI / 180 : argument;
                if (token === 'sin') return Math.sin(angle);
                if (token === 'cos') return Math.cos(angle);
                return Math.tan(angle);
            }
            if (token === 'log') return Math.log10(argument);
            if (token === 'ln') return Math.log(argument);
            return Math.sqrt(argument);
        }

        throw new Error('Unknown value or function');
    }

    if (tokens.length === 0) {
        throw new Error('Enter an expression');
    }

    const result = parseExpression();
    if (position !== tokens.length || !Number.isFinite(result)) {
        throw new Error('Invalid result');
    }
    return result;
}

function appendValue(value) {
    if (display.value === 'Error') {
        display.value = '';
    }
    display.value += value;
    hint.textContent = `${angleMode} · Ready`;
    display.focus();
}

function calculate() {
    try {
        const result = evaluateExpression(display.value);
        lastAnswer = result;
        display.value = String(Number(result.toPrecision(12)));
        hint.textContent = `${angleMode} · Result`;
    } catch (error) {
        display.value = 'Error';
        hint.textContent = error.message;
    }
}

keypad.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button) return;

    if (button.dataset.action === 'clear') {
        display.value = '';
        hint.textContent = `${angleMode} · Ready`;
        display.focus();
    } else if (button.dataset.action === 'delete') {
        display.value = display.value === 'Error' ? '' : display.value.slice(0, -1);
        hint.textContent = `${angleMode} · Ready`;
        display.focus();
    } else if (button.dataset.action === 'calculate') {
        calculate();
    } else if (button.dataset.action === 'toggle-mode') {
        angleMode = angleMode === 'DEG' ? 'RAD' : 'DEG';
        modeKey.textContent = angleMode;
        hint.textContent = `${angleMode} · Ready`;
    } else {
        appendValue(button.dataset.value);
    }
});

document.querySelector('.calculator-form').addEventListener('submit', (event) => {
    event.preventDefault();
    calculate();
});

display.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
        display.value = '';
        hint.textContent = `${angleMode} · Ready`;
    }
});

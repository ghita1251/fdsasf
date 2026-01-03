/**
 * Inserts the algebra symbol into the query input field
 */
function insert(sym) {
    const input = document.getElementById('queryInput');
    input.value += sym;
    input.focus();
}

/**
 * Main Recursive Parser
 * Handles nesting: pi ( sigma ( Table ) )
 */
function parseExpression(expr, db) {
    expr = expr.trim();

    // PROJECTION Logic: π col1, col2 (sub-expr)
    if (expr.startsWith('π')) {
        const match = expr.match(/^π\s*(.*?)\s*\((.*)\)$/s);
        if (!match) throw new Error("Check π syntax: π col1, col2 (Table)");
        
        const cols = match[1].split(',').map(s => s.trim());
        const data = parseExpression(match[2], db);
        
        return data.map(row => {
            let res = {};
            cols.forEach(c => res[c] = row[c]);
            return res;
        });
    }

    // SELECTION Logic: σ condition (sub-expr)
    if (expr.startsWith('σ')) {
        const match = expr.match(/^σ\s*(.*?)\s*\((.*)\)$/s);
        if (!match) throw new Error("Check σ syntax: σ condition (Table)");
        
        const condition = match[1];
        const data = parseExpression(match[2], db);
        
        return data.filter(row => {
            try {
                // Map table attributes to row values for dynamic evaluation
                const jsCond = condition.replace(/=/g, '===').replace(/([a-zA-Z0-9_]+)/g, (m) => {
                    return row.hasOwnProperty(m) ? `row['${m}']` : m;
                });
                return eval(jsCond);
            } catch(e) { return false; }
        });
    }

    // Base Case: Table Name
    if (db[expr]) return db[expr];

    throw new Error(`Unrecognized symbol or table: ${expr}`);
}

/**
 * Orchestrates the UI and the Parser
 */
function executeRA() {
    const query = document.getElementById('queryInput').value;
    const dbText = document.getElementById('dbState').value;
    const resultContainer = document.getElementById('resultContainer');
    const errorBox = document.getElementById('errorBox');
    
    errorBox.innerHTML = "";
    resultContainer.innerHTML = "";

    try {
        const db = JSON.parse(dbText);
        const result = parseExpression(query, db);
        renderTable(result);
    } catch (e) {
        errorBox.innerHTML = `<div class="error-msg">⚠️ ${e.message}</div>`;
    }
}

/**
 * Generates the HTML table for the results
 */
function renderTable(data) {
    const container = document.getElementById('resultContainer');
    if (!data || data.length === 0) {
        container.innerHTML = "<p>Result is an empty set.</p>";
        return;
    }
    
    const keys = Object.keys(data[0]);
    let html = `<table><thead><tr>${keys.map(k => `<th>${k}</th>`).join('')}</tr></thead><tbody>`;
    data.forEach(row => {
        html += `<tr>${keys.map(k => `<td>${row[k]}</td>`).join('')}</tr>`;
    });
    html += "</tbody></table>";
    container.innerHTML = html;
}
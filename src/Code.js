/**
 * Displays the web dashboard.
 */
function doGet() {
  return HtmlService
    .createHtmlOutputFromFile("Index")
    .setTitle("Expense Dashboard")
    .addMetaTag("viewport", "width=device-width, initial-scale=1");
}


/**
 * Returns spreadsheet data to the web page.
 */
function getDashboardData() {
  const spreadsheetId = PropertiesService
    .getScriptProperties()
    .getProperty("EXPENSE_SPREADSHEET_ID");

  if (!spreadsheetId) {
    throw new Error(
      "Spreadsheet ID not found. Run createExpenseDashboard first."
    );
  }

  const spreadsheet = SpreadsheetApp.openById(spreadsheetId);
  const expensesSheet = spreadsheet.getSheetByName("Expenses");

  if (!expensesSheet) {
    throw new Error("The Expenses tab was not found.");
  }

  const lastRow = expensesSheet.getLastRow();

  if (lastRow < 2) {
    return {
      total: 0,
      transactionCount: 0,
      average: 0,
      highest: 0,
      categoryTotals: [],
      recentTransactions: []
    };
  }

  const rows = expensesSheet
    .getRange(2, 1, lastRow - 1, 4)
    .getValues()
    .filter(function (row) {
      return row[0] && row[3] !== "";
    });

  const categoryMap = {};

  let total = 0;
  let highest = 0;

  rows.forEach(function (row) {
    const category = String(row[1] || "Other");
    const amount = Number(row[3]) || 0;

    total += amount;
    highest = Math.max(highest, amount);

    categoryMap[category] =
      (categoryMap[category] || 0) + amount;
  });

  const categoryTotals = Object.keys(categoryMap)
    .map(function (category) {
      return {
        category: category,
        amount: categoryMap[category]
      };
    })
    .sort(function (a, b) {
      return b.amount - a.amount;
    });

  const recentTransactions = rows
    .slice()
    .reverse()
    .slice(0, 10)
    .map(function (row) {
      return {
        date: Utilities.formatDate(
          new Date(row[0]),
          Session.getScriptTimeZone(),
          "yyyy-MM-dd"
        ),
        category: String(row[1] || ""),
        description: String(row[2] || ""),
        amount: Number(row[3]) || 0
      };
    });

  return {
    total: total,
    transactionCount: rows.length,
    average: rows.length ? total / rows.length : 0,
    highest: highest,
    categoryTotals: categoryTotals,
    recentTransactions: recentTransactions
  };
}
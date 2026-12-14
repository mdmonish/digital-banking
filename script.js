"use strict";

// BANKIST APP

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------
// Demo dates are relative to today, so the period filters always have data
const daysAgo = d => new Date(Date.now() - d * 864e5).toISOString();

// What each movement was, kept in movementsDetails (same order as movements).
// Short codes for demo data: "d" deposit, "w" withdrawal, "l" loan,
// "i" interest, "s:Name" sent to Name, "r:Name" received from Name.
const details = (...codes) =>
  codes.map(code => {
    const [c, party] = code.split(":");
    const type = { d: "deposit", w: "withdrawal", l: "loan", i: "interest", s: "sent", r: "received" }[c];
    return party ? { type, party } : { type };
  });

const account1 = {
  owner: "Md Monish",
  movements: [200, 455.23, -306.5, 25000, -642.21, -133.9, 79.97, 1300],
  movementsDetails: details("d", "r:Sarah Smith", "s:Jessica Davis", "l", "w", "s:Rahul Sharma", "i", "d"),
  interestRate: 1.2, // %
  pin: 4829,

  movementsDates: [400, 330, 250, 170, 95, 40, 12, 2].map(daysAgo),
  currency: "INR",
  locale: "en-IN",
};

const account2 = {
  owner: "Jessica Davis",
  movements: [5000, 3400, -150, -790, -3210, -1000, 8500, -30],
  movementsDetails: details("d", "r:Priya Patel", "w", "s:Steven Thomas Williams", "w", "s:Arjun Mehta", "l", "w"),
  interestRate: 1.5,
  pin: 7316,

  movementsDates: [380, 300, 210, 150, 75, 33, 9, 1].map(daysAgo),
  currency: "INR",
  locale: "en-IN",
};

const account3 = {
  owner: "Steven Thomas Williams",
  movements: [200, -200, 340, -300, -20, 50, 400, -460],
  movementsDetails: details("d", "w", "r:Md Monish", "s:Sarah Smith", "w", "i", "d", "w"),
  interestRate: 0.7,
  pin: 5092,

  movementsDates: [350, 280, 190, 120, 60, 25, 8, 3].map(daysAgo),
  currency: "INR",
  locale: "en-IN",
};

const account4 = {
  owner: "Sarah Smith",
  movements: [430, 1000, 700, 50, 90],
  movementsDetails: details("d", "l", "r:Rahul Sharma", "i", "d"),
  interestRate: 1,
  pin: 6481,

  movementsDates: [200, 130, 70, 20, 4].map(daysAgo),
  currency: "INR",
  locale: "en-IN",
};

// Extra demo accounts so the directory has enough people to browse
const createDemoAccount = (owner, pin, movements, movementsDetails) => ({
  owner,
  movements,
  movementsDetails,
  movementsDates: [320, 180, 85, 28, 5].slice(-movements.length).map(daysAgo),
  interestRate: 1.1,
  pin,
  currency: "INR",
  locale: "en-IN",
});

const account5 = createDemoAccount("Rahul Sharma", 3157, [3200, -450, 1200, -80, 640],
  details("d", "s:Priya Patel", "d", "w", "r:Arjun Mehta"));
const account6 = createDemoAccount("Priya Patel", 8264, [5000, -1200, 860, 300, -95],
  details("d", "w", "r:Steven Thomas Williams", "i", "w"));
const account7 = createDemoAccount("Arjun Mehta", 1973, [1500, 2200, -700, 410, -60],
  details("d", "l", "s:Rahul Sharma", "r:Jessica Davis", "w"));

const accounts = [
  account1, account2, account3, account4, account5, account6, account7,
];

// A fresh guest account is generated on every guest login so the sandbox
// always starts from the same state.
const createGuestAccount = function () {
  return {
    owner: "Guest User",
    username: "guest",
    movements: [2500, -120.5, 840, -64.99, 1200, -310, 75.25, -18.4],
    movementsDetails: details("d", "w", "r:Sarah Smith", "w", "l", "s:Md Monish", "i", "w"),
    movementsDates: [30, 26, 21, 15, 10, 6, 3, 1].map(daysAgo),
    interestRate: 1.0,
    pin: null, // guests cannot sign in with a PIN
    currency: "INR",
    locale: "en-IN",
    isGuest: true,
  };
};

// ---------------------------------------------------------------------------
// Elements
// ---------------------------------------------------------------------------
const authScreen = document.getElementById("auth");
const dashboard = document.getElementById("dashboard");
const guestBanner = document.getElementById("guest-banner");

const loginForm = document.getElementById("login-form");
const loginAlert = document.getElementById("login-alert");
const loginAlertText = document.getElementById("login-alert-text");
const inputLoginUsername = document.getElementById("login-user");
const inputLoginPin = document.getElementById("login-pin");
const fieldUser = document.getElementById("field-user");
const fieldPin = document.getElementById("field-pin");
const errorUser = document.getElementById("login-user-error");
const errorPin = document.getElementById("login-pin-error");
const btnTogglePin = document.getElementById("toggle-pin");
const btnLogin = document.getElementById("login-btn");
const btnGuest = document.getElementById("guest-btn");
const btnLogout = document.getElementById("logout-btn");

const labelWelcome = document.querySelector(".welcome");
const labelDate = document.querySelector(".date");
const labelBalance = document.querySelector(".balance__value");
const labelSumIn = document.querySelector(".summary__value--in");
const labelSumOut = document.querySelector(".summary__value--out");
const labelSumInterest = document.querySelector(".summary__value--interest");
const labelTimer = document.querySelector(".timer");

const containerMovements = document.querySelector(".movements");
const toastContainer = document.getElementById("toasts");

const btnTransfer = document.querySelector(".form__btn--transfer");
const btnLoan = document.querySelector(".form__btn--loan");
const btnClose = document.querySelector(".form__btn--close");
const selectPeriod = document.getElementById("movements-period");
const selectType = document.getElementById("movements-type");
const btnDownloadPdf = document.getElementById("download-pdf-btn");
const labelMovementsInfo = document.querySelector(".movements__info");
const labelSummaryPeriod = document.querySelector(".summary__period");

const inputTransferTo = document.querySelector(".form__input--to");
const inputTransferAmount = document.querySelector(".form__input--amount");
const inputLoanAmount = document.querySelector(".form__input--loan-amount");
const inputCloseUsername = document.querySelector(".form__input--user");
const inputClosePin = document.querySelector(".form__input--pin");

const directoryList = document.querySelector(".directory__list");
const directoryCount = document.querySelector(".directory__count");
const directorySearch = document.querySelector(".directory__search");
const transferCard = document.querySelector(".operation--transfer");
const directoryModal = document.getElementById("directory-modal");
const directoryPill = document.getElementById("directory-pill");
const btnOpenDirectory = document.getElementById("open-directory-btn");
const btnFindUser = document.getElementById("find-user-btn");
const btnCloseDirectory = document.getElementById("close-directory-btn");

let currentUser, timer;
// Transaction list view: which period to show and in what order
const DEFAULT_PERIOD = "last10";
const DEFAULT_TYPE = "all";
let movementsPeriod = DEFAULT_PERIOD;
let movementsType = DEFAULT_TYPE;

// ---------------------------------------------------------------------------
// Toast notifications
// ---------------------------------------------------------------------------
const showToast = function (message, type = "info") {
  const toast = document.createElement("div");
  toast.className = `toast toast--${type}`;
  toast.textContent = message;
  toastContainer.appendChild(toast);
  setTimeout(() => {
    toast.classList.add("toast--leaving");
    toast.addEventListener("animationend", () => toast.remove());
  }, 3500);
};

// ---------------------------------------------------------------------------
// Timer
// ---------------------------------------------------------------------------
const startTimer = function () {
  let time = 300; // 5 minutes

  const tick = function () {
    const min = String(Math.trunc(time / 60)).padStart(2, 0);
    const second = String(time % 60).padStart(2, 0);
    labelTimer.textContent = `${min}:${second}`;

    if (time === 0) {
      logout("You were logged out due to inactivity.");
      return;
    }
    time--;
  };

  tick();
  return setInterval(tick, 1000);
};

const resetTimer = function () {
  clearInterval(timer);
  timer = startTimer();
};

// ---------------------------------------------------------------------------
// Formatting
// ---------------------------------------------------------------------------
const priceFormatter = (locale, currency, price) =>
  new Intl.NumberFormat(locale, { style: "currency", currency }).format(price);

const dateFormatter = (locale, date) =>
  new Intl.DateTimeFormat(locale, {
    day: "2-digit",
    year: "numeric",
    month: "2-digit",
  }).format(date);

// ---------------------------------------------------------------------------
// Rendering
// ---------------------------------------------------------------------------
// How each kind of movement is labelled in the statement
const MOVEMENT_TYPES = {
  deposit: { label: "Deposit", describe: () => "Cash deposit" },
  withdrawal: { label: "Withdrawal", describe: () => "Cash withdrawal" },
  sent: { label: "Sent", describe: p => (p ? `Transfer to ${p}` : "Money transfer") },
  received: { label: "Received", describe: p => (p ? `Transfer from ${p}` : "Money received") },
  loan: { label: "Loan", describe: () => "Loan credited" },
  interest: { label: "Interest", describe: () => "Interest credited" },
};

// Record a movement with its date and type in one place
const addMovement = function (acc, amount, type, party) {
  acc.movementsDetails ??= acc.movements.map(m => ({ type: m > 0 ? "deposit" : "withdrawal" }));
  acc.movements.push(amount);
  acc.movementsDates.push(new Date().toISOString());
  acc.movementsDetails.push(party ? { type, party } : { type });
};

// Pair every amount with its date and type, filter by type and period,
// and return them newest first (like a real bank statement)
const getVisibleMovements = function (user) {
  const now = new Date();
  const rows = user.movements.map((mov, i) => ({
    mov,
    date: new Date(user.movementsDates[i]),
    i, // original position, keeps same-day transactions in order
    // Older entries without details fall back to plain deposit / withdrawal
    detail: user.movementsDetails?.[i] ?? { type: mov > 0 ? "deposit" : "withdrawal" },
  }));
  const newestFirst = (a, b) => b.date - a.date;

  const matchesType = r =>
    movementsType === "all" ||
    (movementsType === "in" && r.mov > 0) ||
    (movementsType === "out" && r.mov < 0) ||
    r.detail.type === movementsType;

  const monthsBack = { last3: 3, last6: 6, last12: 12 }[movementsPeriod];
  const typed = rows.filter(matchesType);
  let visible;

  if (movementsPeriod === "last10") {
    visible = [...typed].sort(newestFirst).slice(0, 10);
  } else if (movementsPeriod === "thisMonth" || movementsPeriod === "lastMonth") {
    const ref = new Date(now.getFullYear(), now.getMonth() - (movementsPeriod === "lastMonth"), 1);
    visible = typed.filter(
      r => r.date.getFullYear() === ref.getFullYear() && r.date.getMonth() === ref.getMonth()
    );
  } else if (monthsBack) {
    const from = new Date(now);
    from.setMonth(from.getMonth() - monthsBack);
    visible = typed.filter(r => r.date >= from);
  } else {
    visible = typed; // "all"
  }

  return [...visible].sort(newestFirst);
};

// Human-readable name of the selected period, e.g. "November 2026"
const periodLabel = function (user) {
  const now = new Date();
  const monthName = d =>
    new Intl.DateTimeFormat(user.locale, { month: "long", year: "numeric" }).format(d);
  return {
    last10: "your last 10 transactions",
    thisMonth: monthName(now),
    lastMonth: monthName(new Date(now.getFullYear(), now.getMonth() - 1, 1)),
    last3: "the last 3 months",
    last6: "the last 6 months",
    last12: "the last 12 months",
    all: "all time",
  }[movementsPeriod];
};

// Name of the selected type, e.g. "Sent" or "Money in" ("" for all types)
const typeLabel = () =>
  movementsType === "all" ? "" : selectType.options[selectType.selectedIndex].text;

const displayTransactionMovement = function (user, rows) {
  const kind = typeLabel();
  const count = `${rows.length} transaction${rows.length === 1 ? "" : "s"}`;
  const period = {
    last10: "Most recent",
    all: "All time",
  }[movementsPeriod] ?? periodLabel(user).replace(/^the l/, "L");
  // e.g. "3 transactions · November 2026 · Sent"
  labelMovementsInfo.textContent = [count, period, kind].filter(Boolean).join(" · ");

  if (!rows.length) {
    containerMovements.innerHTML = `<div class="movements__empty">
      <p>No ${kind ? `“${kind}” ` : ""}transactions in ${periodLabel(user)}.</p>
      <span>Try a longer period${kind ? " or a different type" : ""}.</span>
    </div>`;
    return;
  }

  containerMovements.innerHTML = rows
    .map(({ mov, date, detail }) => {
      const { label, describe } = MOVEMENT_TYPES[detail.type] ?? MOVEMENT_TYPES.deposit;
      const credit = mov > 0;
      return `<div class="movements__row">
    <div class="movements__type movements__type--${detail.type}">${label}</div>
    <div class="movements__info-col">
      <div class="movements__desc">${escapeHtml(describe(detail.party))}</div>
      <div class="movements__date">${dateFormatter(user.locale, date)}</div>
    </div>
    <div class="movements__value movements__value--${credit ? "in" : "out"}">${
      credit ? "+" : ""
    }${priceFormatter(user.locale, user.currency, mov)}</div>
  </div>`;
    })
    .join("");
  containerMovements.scrollTop = 0;
};

const displayMovementBalance = function (user) {
  user.balance = user.movements.reduce((acc, curr) => acc + curr, 0);
  labelBalance.textContent = priceFormatter(
    user.locale,
    user.currency,
    user.balance
  );

  labelDate.textContent = new Intl.DateTimeFormat(user.locale, {
    hour: "numeric",
    minute: "numeric",
    day: "2-digit",
    year: "numeric",
    month: "2-digit",
  }).format(new Date());
};

// Totals for the transactions currently shown in the list
const calcSummaryMovement = function (user, movements) {
  const fmt = v => priceFormatter(user.locale, user.currency, v);
  const kind = typeLabel();
  labelSummaryPeriod.textContent = `For ${periodLabel(user)}${kind ? ` · ${kind}` : ""}`;

  const deposits = movements
    .filter(mov => mov > 0)
    .reduce((acc, dpt) => acc + dpt, 0);
  labelSumIn.textContent = fmt(deposits);

  const withdrawn = movements
    .filter(mov => mov < 0)
    .reduce((acc, w) => acc + w, 0);
  labelSumOut.textContent = fmt(Math.abs(withdrawn));

  const interest = movements
    .filter(mov => mov > 0)
    .map(amt => (amt * user.interestRate) / 100)
    .filter(val => val >= 1)
    .reduce((acc, int) => acc + int, 0);
  labelSumInterest.textContent = fmt(interest);
};

// Usernames are the owner's first name, e.g. "Md Monish" -> "jonas"
// (must be at least MIN_USERNAME_LENGTH characters)
const createUsernames = function (accs) {
  accs.forEach(function (acc) {
    acc.username = acc.owner.toLowerCase().split(" ")[0];
    // Every account starts active; closing it flips this to "closed"
    acc.status ??= "active";
  });
};
createUsernames(accounts);

// ---------------------------------------------------------------------------
// Account directory
// ---------------------------------------------------------------------------
const escapeHtml = str =>
  String(str).replace(/[&<>"']/g, ch => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[ch]);

const initials = name =>
  name.split(" ").map(w => w[0]).slice(0, 2).join("").toUpperCase();

// How many people are visible before the list starts scrolling
const DIRECTORY_VISIBLE_ROWS = 4;

const renderDirectory = function () {
  if (!currentUser) return;
  const query = directorySearch.value.trim().toLowerCase();

  // Only people you can actually pay: active, not you, not a guest session
  const recipients = accounts.filter(
    acc => acc !== currentUser && !acc.isGuest && acc.status === "active"
  );

  const visible = recipients
    .filter(
      acc =>
        !query ||
        acc.owner.toLowerCase().includes(query) ||
        acc.username.includes(query)
    )
    .sort((a, b) => a.owner.localeCompare(b.owner));

  directoryPill.textContent = recipients.length;
  directoryCount.textContent = query
    ? `${visible.length} of ${recipients.length} active accounts`
    : `${recipients.length} active account${recipients.length === 1 ? "" : "s"}`;

  if (!visible.length) {
    directoryList.innerHTML = `<li class="directory__empty">${
      recipients.length
        ? "No active accounts match your search."
        : "There are no other active accounts right now."
    }</li>`;
    fitDirectoryHeight();
    return;
  }

  directoryList.innerHTML = visible
    .map(
      acc => `<li class="directory__item">
        <span class="directory__avatar">${escapeHtml(initials(acc.owner))}</span>
        <div class="directory__who">
          <span class="directory__name">${escapeHtml(acc.owner)}</span>
          <span class="directory__user">@${escapeHtml(acc.username)}</span>
        </div>
        <div class="directory__status">
          <span class="badge badge--active">Active</span>
          <span class="directory__meta">${escapeHtml(acc.currency)} account</span>
        </div>
        <div class="directory__action">
          <button type="button" class="directory__send" data-username="${escapeHtml(
            acc.username
          )}">Send money</button>
        </div>
      </li>`
    )
    .join("");

  fitDirectoryHeight();
};

// Keep the list exactly DIRECTORY_VISIBLE_ROWS rows tall, whether it holds
// 1 person, none, or many (the extra ones scroll)
let directoryRowHeight = 0;
const fitDirectoryHeight = function () {
  if (!directoryModal.open) return;
  const row = directoryList.querySelector(".directory__item");
  if (row) {
    // Rows have a bottom border except the last one, so measure with it
    directoryRowHeight =
      row.offsetHeight + (row === directoryList.lastElementChild ? 1 : 0);
  }
  if (!directoryRowHeight) return; // CSS fallback height applies
  directoryList.style.height = `${directoryRowHeight * DIRECTORY_VISIBLE_ROWS}px`;
  directoryList.classList.toggle(
    "directory__list--scroll",
    directoryList.scrollHeight > directoryList.clientHeight + 1
  );
};

const updateUi = function (acc) {
  const rows = getVisibleMovements(acc);
  displayTransactionMovement(acc, rows);
  displayMovementBalance(acc);
  calcSummaryMovement(acc, rows.map(r => r.mov));
  renderDirectory();
};

// ---------------------------------------------------------------------------
// Login: validation & errors
// ---------------------------------------------------------------------------
const setFieldError = function (field, errorEl, message) {
  field.classList.toggle("field--invalid", Boolean(message));
  errorEl.textContent = message || "";
  field.querySelector("input").setAttribute("aria-invalid", Boolean(message));
};

const showLoginAlert = function (message) {
  loginAlertText.textContent = message;
  loginAlert.hidden = false;
  // Restart the shake animation
  loginForm.classList.remove("shake");
  void loginForm.offsetWidth;
  loginForm.classList.add("shake");
};

const clearLoginErrors = function () {
  loginAlert.hidden = true;
  setFieldError(fieldUser, errorUser, "");
  setFieldError(fieldPin, errorPin, "");
};

// ---------------------------------------------------------------------------
// Credential rules
// ---------------------------------------------------------------------------
const MIN_USERNAME_LENGTH = 4;
const MAX_DIGIT_REPEATS = 2;

// True for runs like 1234, 2345, 4321, 9876
const isSequentialPin = function (pin) {
  const d = [...pin].map(Number);
  const steps = d.slice(1).map((n, i) => n - d[i]);
  return steps.every(s => s === 1) || steps.every(s => s === -1);
};

// True if any digit appears more than MAX_DIGIT_REPEATS times, e.g. 1112, 1211
const hasTooManyRepeats = function (pin) {
  const counts = {};
  for (const ch of pin) counts[ch] = (counts[ch] || 0) + 1;
  return Object.values(counts).some(c => c > MAX_DIGIT_REPEATS);
};

const validateLoginInputs = function (username, pin) {
  let valid = true;

  if (!username) {
    setFieldError(fieldUser, errorUser, "Please enter your username.");
    valid = false;
  } else if (username.length < MIN_USERNAME_LENGTH) {
    setFieldError(
      fieldUser,
      errorUser,
      `Username must be at least ${MIN_USERNAME_LENGTH} characters.`
    );
    valid = false;
  } else {
    setFieldError(fieldUser, errorUser, "");
  }

  if (!pin) {
    setFieldError(fieldPin, errorPin, "Please enter your PIN.");
    valid = false;
  } else if (!/^\d{4}$/.test(pin)) {
    setFieldError(fieldPin, errorPin, "PIN must be exactly 4 digits.");
    valid = false;
  } else if (isSequentialPin(pin)) {
    setFieldError(fieldPin, errorPin, "PIN can't be a sequence like 1234 or 4321.");
    valid = false;
  } else if (hasTooManyRepeats(pin)) {
    setFieldError(
      fieldPin,
      errorPin,
      `PIN can't use the same digit more than ${MAX_DIGIT_REPEATS} times.`
    );
    valid = false;
  } else {
    setFieldError(fieldPin, errorPin, "");
  }

  return valid;
};

// ---------------------------------------------------------------------------
// Session
// ---------------------------------------------------------------------------
const startSession = function (account) {
  currentUser = account;
  movementsPeriod = selectPeriod.value = DEFAULT_PERIOD;
  movementsType = selectType.value = DEFAULT_TYPE;

  const firstName = account.owner.split(" ")[0];
  labelWelcome.textContent = account.isGuest
    ? "Welcome, Guest"
    : `Welcome back, ${firstName}`;
  guestBanner.hidden = !account.isGuest;

  authScreen.hidden = true;
  dashboard.hidden = false;
  sizeHeaderBand();
  document.title = "Bankist — Dashboard";

  loginForm.reset();
  clearLoginErrors();

  resetTimer();
  updateUi(currentUser);
};

const logout = function (message) {
  clearInterval(timer);
  if (directoryModal.open) directoryModal.close();

  // Remove the throwaway guest account so it doesn't linger as a transfer target
  if (currentUser?.isGuest) {
    const i = accounts.indexOf(currentUser);
    if (i > -1) accounts.splice(i, 1);
  }
  currentUser = null;

  dashboard.hidden = true;
  authScreen.hidden = false;
  document.title = "Bankist — Sign in";
  inputLoginUsername.focus();

  if (message) showToast(message, "info");
};

// ---------------------------------------------------------------------------
// Event handlers: login
// ---------------------------------------------------------------------------
loginForm.addEventListener("submit", function (e) {
  e.preventDefault();
  loginAlert.hidden = true;

  const username = inputLoginUsername.value.trim().toLowerCase();
  const pin = inputLoginPin.value.trim();

  if (!validateLoginInputs(username, pin)) {
    (fieldUser.classList.contains("field--invalid")
      ? inputLoginUsername
      : inputLoginPin
    ).focus();
    return;
  }

  const account = accounts.find(
    acc => !acc.isGuest && acc.username === username
  );

  if (!account || account.pin !== Number(pin)) {
    // Same message for both cases so we don't reveal which usernames exist
    showLoginAlert("Incorrect username or PIN. Please try again.");
    setFieldError(fieldUser, errorUser, " ");
    setFieldError(fieldPin, errorPin, " ");
    inputLoginPin.value = "";
    inputLoginPin.focus();
    return;
  }

  // Correct credentials, but the owner closed this account earlier
  if (account.status === "closed") {
    showLoginAlert("This account has been closed and can no longer sign in.");
    inputLoginPin.value = "";
    return;
  }

  // Brief loading state for feedback
  btnLogin.classList.add("btn--loading");
  btnLogin.disabled = true;
  setTimeout(() => {
    btnLogin.classList.remove("btn--loading");
    btnLogin.disabled = false;
    startSession(account);
  }, 400);
});

btnGuest.addEventListener("click", function () {
  const existing = accounts.findIndex(acc => acc.isGuest);
  if (existing > -1) accounts.splice(existing, 1);

  const guest = createGuestAccount();
  accounts.push(guest);
  startSession(guest);
  showToast("Guest mode: open the Account directory to find someone to send money to.", "info");
});

// Clear a field's error as soon as the user starts fixing it
[inputLoginUsername, inputLoginPin].forEach(input =>
  input.addEventListener("input", function () {
    const field = input === inputLoginUsername ? fieldUser : fieldPin;
    const err = input === inputLoginUsername ? errorUser : errorPin;
    setFieldError(field, err, "");
    loginAlert.hidden = true;
  })
);

// Only allow digits in the PIN field
inputLoginPin.addEventListener("input", function () {
  inputLoginPin.value = inputLoginPin.value.replace(/\D/g, "");
});

btnTogglePin.addEventListener("click", function () {
  const showing = inputLoginPin.type === "text";
  inputLoginPin.type = showing ? "password" : "text";
  btnTogglePin.textContent = showing ? "Show" : "Hide";
  btnTogglePin.setAttribute("aria-label", showing ? "Show PIN" : "Hide PIN");
});

btnLogout.addEventListener("click", () => logout("You have been logged out."));

// ---------------------------------------------------------------------------
// Amount inputs: digits only (plus one decimal point where allowed).
// Blocks "-", "+", "e" and anything else typed or pasted.
// ---------------------------------------------------------------------------
const restrictToAmount = function (input, { decimals = 0 } = {}) {
  input.addEventListener("input", function () {
    // For whole-number fields, drop anything after a decimal point
    // so a pasted "250.75" becomes 250, not 25075
    const raw = decimals ? input.value : input.value.split(".")[0];
    let v = raw.replace(decimals ? /[^\d.]/g : /\D/g, "");
    if (decimals) {
      const [whole, ...rest] = v.split(".");
      v = rest.length ? `${whole}.${rest.join("").slice(0, decimals)}` : whole;
    }
    input.value = v;
  });
};

restrictToAmount(inputTransferAmount, { decimals: 2 });
restrictToAmount(inputLoanAmount); // loans are whole rupees
restrictToAmount(inputClosePin);

// ---------------------------------------------------------------------------
// Event handlers: operations
// ---------------------------------------------------------------------------
// Mark an operation input as wrong: red outline, toast, focus. The value the
// user typed is kept so they can fix it instead of retyping everything.
const opError = function (input, message) {
  input.classList.add("form__input--invalid");
  input.setAttribute("aria-invalid", "true");
  input.focus();
  input.select?.();
  showToast(message, "error");
};

const clearOpErrors = (...inputs) =>
  inputs.forEach(input => {
    input.classList.remove("form__input--invalid");
    input.removeAttribute("aria-invalid");
  });

// Fixing a field removes its red outline
[inputTransferTo, inputTransferAmount, inputLoanAmount, inputCloseUsername, inputClosePin].forEach(
  input => input.addEventListener("input", () => clearOpErrors(input))
);

const fmtMoney = (acc, v) => priceFormatter(acc.locale, acc.currency, v);

// Live check while typing: amount can't go above the current balance
inputTransferAmount.addEventListener("input", function () {
  const amount = Number(inputTransferAmount.value);
  if (currentUser && amount > currentUser.balance) {
    inputTransferAmount.classList.add("form__input--invalid");
    inputTransferAmount.title = `Your balance is ${fmtMoney(currentUser, currentUser.balance)}`;
  } else {
    inputTransferAmount.title = "";
  }
});

btnTransfer.addEventListener("click", function (e) {
  e.preventDefault();
  clearOpErrors(inputTransferTo, inputTransferAmount);

  const rawAmount = inputTransferAmount.value.trim();
  const amount = Number(rawAmount);
  const to = inputTransferTo.value.trim().toLowerCase();
  const receiverAcc = accounts.find(acc => acc.username === to);

  if (!to) return opError(inputTransferTo, "Enter who you want to send money to.");
  if (!receiverAcc) return opError(inputTransferTo, `No account found for "${to}".`);
  if (receiverAcc === currentUser)
    return opError(inputTransferTo, "You can't transfer money to yourself.");
  if (receiverAcc.status === "closed")
    return opError(inputTransferTo, `${receiverAcc.owner}'s account is closed and can't receive money.`);
  if (!rawAmount) return opError(inputTransferAmount, "Enter the amount you want to send.");
  if (!Number.isFinite(amount) || amount <= 0)
    return opError(inputTransferAmount, "Enter an amount greater than 0.");
  if (currentUser.balance <= 0)
    return opError(inputTransferAmount, "Your balance is too low to send money.");
  if (amount > currentUser.balance)
    return opError(
      inputTransferAmount,
      `You can't send more than your balance of ${fmtMoney(currentUser, currentUser.balance)}.`
    );

  addMovement(currentUser, -amount, "sent", receiverAcc.owner);
  addMovement(receiverAcc, amount, "received", currentUser.owner);

  // Success: now it's safe to clear the form
  inputTransferAmount.value = inputTransferTo.value = "";
  inputTransferAmount.blur();
  resetTimer();
  updateUi(currentUser);
  showToast(`Sent ${fmtMoney(currentUser, amount)} to ${receiverAcc.owner}.`, "success");
});

btnLoan.addEventListener("click", function (e) {
  e.preventDefault();
  clearOpErrors(inputLoanAmount);

  const amount = Math.floor(Number(inputLoanAmount.value));
  if (!inputLoanAmount.value.trim())
    return opError(inputLoanAmount, "Enter the loan amount you need.");
  if (!(amount > 0)) return opError(inputLoanAmount, "Enter a loan amount greater than 0.");
  if (!currentUser.movements.some(dpt => dpt >= amount * 0.1))
    return opError(
      inputLoanAmount,
      `Loan denied: you need at least one deposit of ${fmtMoney(currentUser, amount * 0.1)} (10% of the amount).`
    );

  inputLoanAmount.value = "";
  inputLoanAmount.blur();

  // Capture the account now; the user may log out or switch before approval
  const account = currentUser;
  showToast("Loan request submitted. Processing…", "info");

  setTimeout(function () {
    addMovement(account, amount, "loan");
    if (currentUser === account) {
      resetTimer();
      updateUi(account);
      showToast("Loan approved and deposited!", "success");
    }
  }, 2500);
});

btnClose.addEventListener("click", function (e) {
  e.preventDefault();
  clearOpErrors(inputCloseUsername, inputClosePin);

  if (currentUser.isGuest)
    return showToast("Guest accounts can't be closed. Just log out!", "error");

  const user = inputCloseUsername.value.trim().toLowerCase();
  const pin = inputClosePin.value.trim();
  if (!user) return opError(inputCloseUsername, "Enter your username to confirm.");
  if (user !== currentUser.username)
    return opError(inputCloseUsername, "That username doesn't match this account.");
  if (!pin) return opError(inputClosePin, "Enter your PIN to confirm.");
  if (Number(pin) !== currentUser.pin)
    return opError(inputClosePin, "Incorrect PIN for this account.");

  inputClosePin.value = inputCloseUsername.value = "";
  // Keep the account so the directory can show it as closed
  currentUser.status = "closed";
  currentUser.closedAt = new Date().toISOString();
  logout("Your account has been closed.");
});

// Directory popup: open, close, search, filter and quick "Send money"
const openDirectory = function () {
  directorySearch.value = "";
  directoryModal.showModal();
  renderDirectory(); // render after opening so row heights can be measured
  directoryList.scrollTop = 0;
  directorySearch.focus();
  resetTimer();
};

[btnOpenDirectory, btnFindUser].forEach(btn =>
  btn.addEventListener("click", openDirectory)
);
btnCloseDirectory.addEventListener("click", () => directoryModal.close());

// Click on the dimmed backdrop (outside the panel) closes the popup
directoryModal.addEventListener("click", function (e) {
  if (e.target === directoryModal) directoryModal.close();
});

directorySearch.addEventListener("input", renderDirectory);

// Esc inside the search box would only clear it; close the popup instead
directorySearch.addEventListener("keydown", function (e) {
  if (e.key === "Escape") {
    e.preventDefault();
    directoryModal.close();
  }
});

window.addEventListener("resize", fitDirectoryHeight);

directoryList.addEventListener("click", function (e) {
  const btn = e.target.closest(".directory__send");
  if (!btn || btn.disabled) return;
  directoryModal.close();
  inputTransferTo.value = btn.dataset.username;
  transferCard.scrollIntoView({ behavior: "smooth", block: "center" });
  transferCard.classList.remove("flash");
  void transferCard.offsetWidth;
  transferCard.classList.add("flash");
  inputTransferAmount.focus({ preventScroll: true });
  resetTimer();
});

// Transaction list: period and type filters
selectPeriod.addEventListener("change", function () {
  movementsPeriod = selectPeriod.value;
  resetTimer();
  updateUi(currentUser);
});

selectType.addEventListener("change", function () {
  movementsType = selectType.value;
  resetTimer();
  updateUi(currentUser);
});

// ---------------------------------------------------------------------------
// PDF statement for the selected Show + Type filters
// ---------------------------------------------------------------------------
const statementRange = function (user, listed) {
  const now = new Date();
  const startOfDay = d => new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const oldest = listed.length ? listed[0].date : now;
  const monthsBack = { last3: 3, last6: 6, last12: 12 }[movementsPeriod];

  if (movementsPeriod === "thisMonth")
    return { from: new Date(now.getFullYear(), now.getMonth(), 1), to: now };
  if (movementsPeriod === "lastMonth")
    return {
      from: new Date(now.getFullYear(), now.getMonth() - 1, 1),
      to: new Date(now.getFullYear(), now.getMonth(), 0),
    };
  if (monthsBack) {
    const from = new Date(now);
    from.setMonth(from.getMonth() - monthsBack);
    return { from: startOfDay(from), to: now };
  }
  if (movementsPeriod === "all") {
    const first = user.movementsDates.map(d => new Date(d)).sort((a, b) => a - b)[0] ?? now;
    return { from: startOfDay(first), to: now };
  }
  return { from: startOfDay(oldest), to: now }; // last 10
};

const buildStatementData = function (user) {
  const byDate = (a, b) => a.date - b.date || a.i - b.i;
  const listed = getVisibleMovements(user).sort(byDate); // statements read oldest first
  const showBalance = movementsType === "all";

  // Opening balance = everything that happened before the first listed row
  let openingBalance = 0;
  if (showBalance && listed.length) {
    const all = user.movements
      .map((mov, i) => ({ mov, i, date: new Date(user.movementsDates[i]) }))
      .sort(byDate);
    const firstIdx = all.findIndex(r => r.i === listed[0].i);
    openingBalance = all.slice(0, firstIdx).reduce((s, r) => s + r.mov, 0);
  }

  const { from, to } = statementRange(user, listed);
  const now = new Date();
  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const monthSlug = d => `${MONTHS[d.getMonth()].toLowerCase()}-${d.getFullYear()}`;
  const periodSlug = {
    last10: "last-10",
    thisMonth: monthSlug(now),
    lastMonth: monthSlug(new Date(now.getFullYear(), now.getMonth() - 1, 1)),
    last3: "last-3-months",
    last6: "last-6-months",
    last12: "last-12-months",
    all: "all",
  }[movementsPeriod];

  return {
    account: {
      owner: user.owner,
      username: user.username,
      currency: user.currency,
      locale: user.locale,
      status: user.status ?? "active",
    },
    periodName: selectPeriod.options[selectPeriod.selectedIndex].text,
    typeLabel: typeLabel() || "All types",
    showBalance,
    openingBalance,
    from,
    to,
    generatedText: `${String(now.getDate()).padStart(2, "0")} ${MONTHS[now.getMonth()]} ${now.getFullYear()}, ${new Intl.DateTimeFormat("en-IN", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    }).format(now)}`,
    rows: listed.map(r => {
      const t = MOVEMENT_TYPES[r.detail.type] ?? MOVEMENT_TYPES.deposit;
      return {
        date: r.date,
        mov: r.mov,
        type: r.detail.type,
        label: t.label,
        desc: t.describe(r.detail.party),
      };
    }),
    fileName: `Bankist-statement-${user.username}-${periodSlug}${
      movementsType === "all" ? "" : `-${movementsType}`
    }.pdf`,
  };
};

btnDownloadPdf.addEventListener("click", async function () {
  if (!currentUser) return;
  resetTimer();

  const data = buildStatementData(currentUser);
  if (!data.rows.length)
    return showToast("There are no transactions to export for these filters.", "error");

  const label = btnDownloadPdf.querySelector(".btn-pdf__text");
  btnDownloadPdf.disabled = true;
  label.textContent = "Preparing…";
  try {
    await window.BankistStatement.download(data);
    showToast(`Statement downloaded: ${data.fileName}`, "success");
  } catch (err) {
    console.error(err);
    showToast("Sorry, the PDF couldn't be created. Please try again.", "error");
  } finally {
    btnDownloadPdf.disabled = false;
    label.textContent = "Download PDF";
  }
});

// ---------------------------------------------------------------------------
// Dashboard header band: end it a little below the top of the first card,
// whatever the screen size or whether the guest banner is showing.
// ---------------------------------------------------------------------------
const BAND_OVERLAP = 90; // px of the cards that sit on the green band
const sizeHeaderBand = function () {
  if (dashboard.hidden) return;
  const card = document.querySelector(".movements-card");
  const top = card.getBoundingClientRect().top - dashboard.getBoundingClientRect().top;
  dashboard.style.setProperty("--band-h", `${Math.round(top + BAND_OVERLAP)}px`);
};
window.addEventListener("resize", sizeHeaderBand);
new ResizeObserver(sizeHeaderBand).observe(document.querySelector(".balance"));

// ---------------------------------------------------------------------------
// Login background video: load and play only when the brand panel is shown
// (wider than 900px) and the user hasn't asked for reduced motion.
// ---------------------------------------------------------------------------
const authVideo = document.getElementById("auth-video");
const wideScreen = window.matchMedia("(min-width: 901px)");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

const syncAuthVideo = function () {
  const shouldPlay = wideScreen.matches && !reduceMotion.matches && !authScreen.hidden;
  if (!shouldPlay) {
    authVideo.pause();
    return;
  }
  if (!authVideo.src) {
    authVideo.src = authVideo.dataset.src;
    authVideo.load();
  }
  authVideo.play().catch(() => {}); // autoplay blocked: the gradient stays
};

authVideo.addEventListener("playing", () => authVideo.classList.add("is-playing"));
wideScreen.addEventListener("change", syncAuthVideo);
reduceMotion.addEventListener("change", syncAuthVideo);
// Pause while the dashboard is open, resume on the login screen
new MutationObserver(syncAuthVideo).observe(authScreen, { attributes: true, attributeFilter: ["hidden"] });
syncAuthVideo();

inputLoginUsername.focus();

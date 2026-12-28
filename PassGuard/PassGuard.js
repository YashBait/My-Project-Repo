
const passwordInput = document.getElementById("password");
const toggleButton = document.getElementById("togglePassword");

const strengthText = document.getElementById("strengthText");
const strengthBar = document.getElementById("strengthBar");
const scoreText = document.getElementById("scoreText");
const lengthText = document.getElementById("lengthText");
const warning = document.getElementById("warning");

// Character set estimation
function getCharacterPool(password) {
  let pool = 0;

  if (/[a-z]/.test(password)) pool += 26;
  if (/[A-Z]/.test(password)) pool += 26;
  if (/[0-9]/.test(password)) pool += 10;
  if (/[^a-zA-Z0-9]/.test(password)) pool += 33;

  return pool;
}

// Basic predictable-pattern detection
function hasWeakPattern(password) {
  const lower = password.toLowerCase();

  const common = [
    "password", "password123", "123456",
    "12345678", "qwerty", "admin",
    "letmein", "welcome", "iloveyou"
  ];

  if (common.includes(lower)) return true;

  if (/(.)\1{3,}/.test(password)) return true;

  if (/1234|2345|3456|abcd|qwer/i.test(password)) {
    return true;
  }

  return false;
}

// Format estimated time
function formatTime(logSeconds) {
  if (!Number.isFinite(logSeconds)) return "Very long";

  if (logSeconds < 0) return "Less than a second";

  const yearsLog = Math.log10(31557600);

  if (logSeconds < 1) return "Less than 10 seconds";

  if (logSeconds < Math.log10(60)) {
    return "Under a minute";
  }

  if (logSeconds < Math.log10(3600)) {
    return "Under an hour";
  }

  if (logSeconds < Math.log10(86400)) {
    return "Under a day";
  }

  if (logSeconds < yearsLog) {
    return "Under a year";
  }

  const logYears = logSeconds - yearsLog;

  if (logYears < 3) {
    return "About " + Math.round(10 ** logYears) + " years";
  }

  if (logYears < 6) {
    return "Thousands of years";
  }

  if (logYears < 9) {
    return "Millions of years";
  }

  if (logYears < 12) {
    return "Billions of years";
  }

  return "Trillions+ of years";
}

// Calculate theoretical median guessing time
function estimateTime(password, guessesPerSecond) {
  const pool = getCharacterPool(password);
  const length = Array.from(password).length;

  if (!pool || !length) return "--";

  // log10(pool ^ length / (2 * guessesPerSecond))
  const logSeconds =
    length * Math.log10(pool) -
    Math.log10(2 * guessesPerSecond);

  return formatTime(logSeconds);
}

// Update checklist
function updateCheck(id, condition, label) {
  const element = document.getElementById(id);

  element.classList.toggle("valid", condition);

  element.textContent =
    (condition ? "✓ " : "○ ") + label;
}

// Analyze password
function analyzePassword() {
  const password = passwordInput.value;
  const chars = Array.from(password);
  const length = chars.length;

  if (!password) {
    strengthText.textContent = "Not analyzed";
    strengthText.style.color = "#91a2b9";

    strengthBar.style.width = "0%";
    scoreText.textContent = "0 / 100";
    lengthText.textContent = "0 characters";

    document.getElementById("onlineTime").textContent = "--";
    document.getElementById("offlineTime").textContent = "--";

    warning.hidden = true;

    updateCheck("lengthCheck", false, "At least 12 characters");
    updateCheck("upperCheck", false, "Uppercase letters (A-Z)");
    updateCheck("lowerCheck", false, "Lowercase letters (a-z)");
    updateCheck("numberCheck", false, "Numbers (0-9)");
    updateCheck("specialCheck", false, "Special characters");
    updateCheck("uniqueCheck", false, "No excessive repetition");

    return;
  }

  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const hasSpecial = /[^a-zA-Z0-9]/.test(password);

  const hasLength = length >= 12;
  const hasUnique = !/(.)\1{3,}/.test(password);

  updateCheck("lengthCheck", hasLength, "At least 12 characters");
  updateCheck("upperCheck", hasUpper, "Uppercase letters (A-Z)");
  updateCheck("lowerCheck", hasLower, "Lowercase letters (a-z)");
  updateCheck("numberCheck", hasNumber, "Numbers (0-9)");
  updateCheck("specialCheck", hasSpecial, "Special characters");
  updateCheck("uniqueCheck", hasUnique, "No excessive repetition");

  lengthText.textContent = length + " characters";

  // Basic heuristic score
  let score = 0;

  score += Math.min(length * 3, 36);
  score += hasUpper ? 12 : 0;
  score += hasLower ? 12 : 0;
  score += hasNumber ? 12 : 0;
  score += hasSpecial ? 15 : 0;
  score += hasUnique ? 8 : 0;

  const weakPattern = hasWeakPattern(password);

  if (weakPattern) score -= 30;

  if (length < 8) score -= 15;

  score = Math.max(0, Math.min(100, score));

  // Avoid giving high confidence to short passwords
  let strength = "Weak";
  let color = "#ef626c";

  if (score >= 40) {
    strength = "Fair";
    color = "#f0bd55";
  }

  if (score >= 65) {
    strength = "Strong";
    color = "#58c9e8";
  }

  if (score >= 85) {
    strength = "Very Strong";
    color = "#36e5a0";
  }

  if (weakPattern) {
    strength = "Weak";
    color = "#ef626c";
    score = Math.min(score, 39);
  }

  strengthText.textContent = strength;
  strengthText.style.color = color;

  strengthBar.style.width = score + "%";
  strengthBar.style.background = color;

  scoreText.textContent = score + " / 100";

  // Illustrative assumptions, not universal attack speeds:
  // Online: 1,000 guesses per second
  // Offline: 10 billion guesses per second
  document.getElementById("onlineTime").textContent =
    estimateTime(password, 1000);

  document.getElementById("offlineTime").textContent =
    estimateTime(password, 10_000_000_000);

  if (weakPattern) {
    warning.hidden = false;
    warning.textContent =
      "Warning: This password contains a common word or predictable pattern. " +
      "Its actual security may be much lower than its character variety suggests.";
  } else if (length < 12) {
    warning.hidden = false;
    warning.textContent =
      "Consider using at least 12-16 characters, preferably a randomly generated password.";
  } else {
    warning.hidden = true;
  }
}

// Live analysis
passwordInput.addEventListener("input", analyzePassword);

// Show / hide password
toggleButton.addEventListener("click", () => {
  const hidden = passwordInput.type === "password";

  passwordInput.type = hidden ? "text" : "password";
  toggleButton.textContent = hidden ? "Hide" : "Show";
});

// Password generator
const lengthSlider = document.getElementById("passwordLength");
const lengthValue = document.getElementById("lengthValue");

lengthSlider.addEventListener("input", () => {
  lengthValue.textContent = lengthSlider.value;
});

// Generate unbiased random indexes using Web Crypto
function secureRandomIndex(max) {
  if (!Number.isSafeInteger(max) || max < 1 || max > 256) {
    throw new Error("Invalid character set");
  }

  const limit = Math.floor(256 / max) * max;
  const random = new Uint8Array(1);

  do {
    crypto.getRandomValues(random);
  } while (random[0] >= limit);

  return random[0] % max;
}

function generateSecurePassword() {
  const upper = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const lower = "abcdefghijklmnopqrstuvwxyz";
  const numbers = "0123456789";
  const symbols = "!@#$%^&*()-_=+[]{}?";

  let pool = "";
  let required = [];

  if (document.getElementById("genUpper").checked) {
    pool += upper;
    required.push(upper);
  }

  if (document.getElementById("genLower").checked) {
    pool += lower;
    required.push(lower);
  }

  if (document.getElementById("genNumbers").checked) {
    pool += numbers;
    required.push(numbers);
  }

  if (document.getElementById("genSymbols").checked) {
    pool += symbols;
    required.push(symbols);
  }

  if (!pool) {
    alert("Please select at least one character type.");
    return;
  }

  const length = Number(lengthSlider.value);

  if (length < required.length) {
    alert("Password length is too short for selected options.");
    return;
  }

  if (!window.crypto || !crypto.getRandomValues) {
    alert("Secure password generation is unavailable in this browser.");
    return;
  }

  let password = [];

  // Guarantee at least one character from each selected category
  for (const set of required) {
    password.push(set[secureRandomIndex(set.length)]);
  }

  // Fill remaining positions
  while (password.length < length) {
    password.push(pool[secureRandomIndex(pool.length)]);
  }

  // Securely shuffle the generated characters
  for (let i = password.length - 1; i > 0; i--) {
    const j = secureRandomIndex(i + 1);
    [password[i], password[j]] = [password[j], password[i]];
  }

  const result = password.join("");

  document.getElementById("generatedPassword").value = result;
}

document.getElementById("generatePassword")
  .addEventListener("click", generateSecurePassword);

// Copy generated password
document.getElementById("copyPassword")
  .addEventListener("click", async () => {
    const generated = document.getElementById("generatedPassword");
    const button = document.getElementById("copyPassword");

    if (!generated.value) {
      alert("Generate a password first!");
      return;
    }

    try {
      await navigator.clipboard.writeText(generated.value);
      button.textContent = "Copied!";

      setTimeout(() => {
        button.textContent = "Copy";
      }, 1500);
    } catch {
      alert("Clipboard access unavailable. Please copy it manually.");
    }
  });

// Initial state
analyzePassword();

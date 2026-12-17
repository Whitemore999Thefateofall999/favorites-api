// bankAccount.js
// Task (JS #4): simulate a simple bank account object with deposit and withdraw methods.

function createAccount(owner, openingBalance = 0) {
  let balance = openingBalance; // private state: only the methods below can change it
  return {
    owner,
    deposit(amount) {
      if (amount <= 0) throw new Error('Deposit must be positive'); // reject bad input
      balance += amount;
      return balance;
    },
    withdraw(amount) {
      if (amount <= 0) throw new Error('Withdrawal must be positive');
      if (amount > balance) throw new Error('Insufficient funds');  // balance cannot go below zero
      balance -= amount;
      return balance;
    },
    getBalance() {
      return balance;
    },
  };
}

const account = createAccount('George', 100);
console.log(account.deposit(50));   // 150
console.log(account.withdraw(30));  // 120
console.log(account.getBalance());  // 120
try {
  account.withdraw(1000);
} catch (err) {
  console.log(err.message);         // Insufficient funds
}
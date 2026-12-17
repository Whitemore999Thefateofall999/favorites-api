// isPrime.js
// Task (JS #3): return true if a number is prime.

function isPrime(n) {
  if (!Number.isInteger(n) || n < 2) return false; // primes are whole numbers of 2 or more
  if (n < 4) return true;          // 2 and 3 are prime
  if (n % 2 === 0) return false;   // even numbers above 2 are never prime
  // Only test odd divisors up to the square root of n: if n had a larger
  // factor, it would also have a smaller one that we would already have found.
  for (let i = 3; i * i <= n; i += 2) {
    if (n % i === 0) return false; // found a divisor, so not prime
  }
  return true;                     // no divisor found, so prime
}

console.log(isPrime(2), isPrime(17), isPrime(21), isPrime(1)); // true true false false
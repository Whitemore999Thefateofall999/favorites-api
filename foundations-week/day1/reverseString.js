// reverseString.js
// Task (JS #1): reverse a string manually (no built-ins like reverse(), split() or join()).

function reverseString(str) {
  let result = '';                 // the reversed text is built here
  // start at the LAST character (index length - 1) and walk back to index 0
  for (let i = str.length - 1; i >= 0; i--) {
    result += str[i];              // add each character to the end of result
  }
  return result;
}

console.log(reverseString('hello')); // olleh
console.log(reverseString('chess')); // ssehc
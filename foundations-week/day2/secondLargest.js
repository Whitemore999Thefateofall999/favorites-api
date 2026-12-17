// secondLargest.js
// Task (JS #2): find the second largest number in an array.

function secondLargest(arr) {
  let largest = -Infinity;   // biggest value seen so far
  let second = -Infinity;    // second biggest DIFFERENT value seen so far
  for (const n of arr) {
    if (n > largest) {
      second = largest;      // the old largest becomes the second largest
      largest = n;
    } else if (n < largest && n > second) {
      second = n;            // below the largest but above the current second
    }                        // (n < largest also skips duplicates of the largest)
  }
  return second === -Infinity ? null : second; // null when there is no second value
}

console.log(secondLargest([4, 9, 2, 9, 7])); // 7
console.log(secondLargest([5, 5]));          // null
console.log(secondLargest([1, 2]));          // 1
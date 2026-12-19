// Find the transfer filter on the page after the HTML has loaded.
const search = document.querySelector('input[type=search]')
// Skip this entire block on pages without a search box.
if (search) {
  // Copy the displayed table rows into an array so we can use Array.some.
  const rows = [...document.querySelectorAll('tbody tr')]
  // Hide the filter when the history is empty.
  search.hidden = !rows.length
  // Run this callback on each edit, including pasting and clearing.
  search.addEventListener('input', () => {
    // Ignore outer spaces and letter case.
    const query = search.value.trim().toLowerCase()
    // Compare the direction in the first column with the search text and hide nonmatches.
    for (const row of rows) row.hidden = !row.cells[0].textContent.toLowerCase().includes(query)
    // Hide the empty message whenever at least one row is visible.
    document.querySelector('#empty').hidden = rows.some((row) => !row.hidden)
  })
}

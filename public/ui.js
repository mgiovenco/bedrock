const search = document.querySelector('input[type=search]')
if (search) {
  const rows = [...document.querySelectorAll('tbody tr')]
  search.hidden = !rows.length
  search.addEventListener('input', () => {
    const query = search.value.trim().toLowerCase()
    for (const row of rows) row.hidden = !row.cells[0].textContent.toLowerCase().includes(query)
    document.querySelector('#empty').hidden = rows.some((row) => !row.hidden)
  })
}

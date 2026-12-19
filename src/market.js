// Illustrative data only. Replace with your own licensed data service.
const companies = [
 ['ALP','Alpine Systems','Technology',148.21,2.31,84],
 ['BRKX','Brookline Energy','Energy',74.58,-1.04,72],
 ['CST','Coastal Bancorp','Financials',96.43,1.62,68],
 ['DOV','Dovetail Health','Healthcare',214.19,3.15,91],
 ['ELM','Elm & Co.','Consumer',53.12,-0.61,63],
 ['FWD','Forward Rail','Industrials',125.37,0.92,78],
 ['GRO','Grove Solar','Energy',43.67,1.19,75],
 ['HLN','Highland Networks','Technology',182.82,-2.11,87]
]
export const symbols=companies.map(row=>row[0])
export function market(db,id,watchOnly=false) {
  const saved=new Set(db.prepare('SELECT symbol FROM watchlist WHERE user_id=?').all(id).map(row=>row.symbol))
  return companies.map(([symbol,name,sector,price,change,strength])=>({
    symbol,name,sector,price,change,score:Math.round(strength*.85+(change+5)*1.5),saved:saved.has(symbol)
  })).filter(row=>!watchOnly||row.saved)
}

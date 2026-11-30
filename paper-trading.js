// All balances and orders are local simulation data. No exchange credentials or orders.
export const INITIAL_USDT = 10_000;
export const BUY_FRACTION = 0.20;

export function createWallet() {
  return { usdt: INITIAL_USDT, btc: 0, running: false, lastEvaluated: null,
    lastSignal: 'Waiting for a closed candle', trades: [] };
}

export function equity(wallet, price) {
  return wallet.usdt + wallet.btc * (Number.isFinite(price) && price > 0 ? price : 0);
}

// Forecast[0] predicts the candle immediately following the latest CLOSED candle.
export function evaluateCandle(wallet, { candleTime, interval, price, predictedPrice, threshold }) {
  if (!wallet.running || !Number.isFinite(price) || price <= 0 ||
      !Number.isFinite(predictedPrice) || predictedPrice <= 0 ||
      !Number.isFinite(threshold) || threshold <= 0 || !Number.isFinite(candleTime)) return null;
  const key = `${interval}:${candleTime}`;
  if (wallet.lastEvaluated === key) return null;
  wallet.lastEvaluated = key;
  const change = (predictedPrice / price - 1) * 100;
  let side = 'HOLD';
  let quantity = 0;
  if (change > threshold && wallet.btc === 0 && wallet.usdt > 0) {
    side = 'BUY';
    const spent = wallet.usdt * BUY_FRACTION;
    quantity = spent / price;
    wallet.usdt -= spent;
    wallet.btc += quantity;
  } else if (change < -threshold && wallet.btc > 0) {
    side = 'SELL';
    quantity = wallet.btc;
    wallet.usdt += quantity * price;
    wallet.btc = 0;
  }
  wallet.lastSignal = `${side} · forecast ${change >= 0 ? '+' : ''}${change.toFixed(4)}%`;
  if (side === 'HOLD') return { side, change };
  const trade = { time: candleTime, interval, side, price, quantity, change,
    usdt: wallet.usdt, btc: wallet.btc, equity: equity(wallet, price) };
  wallet.trades.unshift(trade);
  return trade;
}

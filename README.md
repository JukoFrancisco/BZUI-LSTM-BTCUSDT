# BTC/USDT LSTM Paper-Trading Bot

ITD105 Big Data Analytics laboratory project. This project extends the [MSU-IIT BZUI-LSTM-BTCUSDT reference dashboard](https://github.com/msuiit-ph/BZUI-LSTM-BTCUSDT) with a local simulated wallet, forecast-driven BUY/SELL/HOLD decisions, and a trade log. It never creates exchange accounts, uses API keys, or places real orders. The public Binance klines endpoint provides read-only candle data.

## Run on a Mac

1. Clone or download this repository and open its root folder in VS Code.
2. In that folder, run `python3 -m http.server 8000 --bind 127.0.0.1` in Terminal. Alternatively, use VS Code Live Server.
3. Open `http://127.0.0.1:8000/` in a browser with internet access. Wait for the chart and forecast to load.
4. Select the 1-second timeframe for quick testing. The default is 300 candles and a 20-candle model window; 100 candles may train faster on slower machines.
5. Set a signal threshold, click **Start bot**, and wait for new closed candles. Click **Stop bot** to prevent new trades while the chart continues updating. **Reset account** clears the wallet and trade history and stops the bot. Refreshing the page also resets the in-memory account.

## Architecture

| File | Responsibility |
| --- | --- |
| `index.html` | bzUI dashboard, forecast chart, network visualizations, wallet and controls. |
| `app.js` | Public candle fetching, closed-candle filtering, LSTM training and projection, visual updates, and bot integration. |
| `tiny-lstm.js` | Original single-cell JavaScript LSTM with forward pass and backpropagation through time. |
| `unroll-graph.js` | Original unrolled LSTM network visualization. |
| `paper-trading.js` | In-memory dummy account, portfolio valuation, signal decisions and simulated execution. |

The application fetches public BTCUSDT candles every second, discards the forming candle, normalizes percentage returns, trains the LSTM on sliding windows, and projects 20 future prices. The bot uses the first forecast price (`forecast[0]`), representing the next candle. It evaluates each new closed candle only once, even if the screen refreshes or settings cause recalculation. The chart can continue running when the bot is stopped.

## Account and strategy

| Setting | Value |
| --- | --- |
| Symbol | BTCUSDT spot |
| Initial dummy balance | 10,000.00 USDT and 0 BTC |
| Model window / projection | 20 past candles / 20 future steps by default |
| Model training | 30 epochs per new closed candle; learning rate 0.005 |
| Example test timeframe | 1 second (other intervals selectable) |
| Signal threshold | ±0.01% by default; adjustable in dashboard before or during testing |
| BUY size | 20% of available USDT; only when no BTC is held |
| SELL size | All held BTC |
| Execution price | Latest closed candle's close |
| Fees / slippage | None in this simplified simulation |

`expected change (%) = (next predicted close / latest closed close - 1) × 100`.

- **BUY:** expected change > positive threshold, wallet has USDT, and no BTC is held.
- **SELL:** expected change < negative threshold, and BTC is held.
- **HOLD:** all other valid forecasts, including signals while already in the corresponding position.

Orders use only dummy arithmetic: a BUY subtracts USDT spent and adds `spent / price` BTC; a SELL credits `held BTC × price` USDT and clears BTC. Every executed order is recorded with candle timestamp, side, execution price, quantity, forecast change and updated balances. HOLD changes no balances. `equity = USDT + BTC × latest closed price`; `net PnL = equity - 10,000 USDT`, including unrealized change on BTC currently held. Values on screen are rounded only for display. A reset returns the account to its starting values.

## Observed run and screenshots

The attached screenshots document the application's starting wallet and an observed browser run on **November 30, 2026**. The run uses the **1-second** timeframe, **300 selected candles**, a **20-candle** input window, and a manually adjusted **0.001%** signal threshold. The initial-wallet screenshot shows the page's **0.01% default threshold** and was supplied separately; it does not establish that the starting-state capture and the trading run were the same browser session. The chart and trade log also capture different moments. This is one short demonstration, not a controlled performance evaluation.

| Evidence | Observed value |
| --- | --- |
| Bot state | Running |
| Initial dummy account | 10,000.00 USDT, 0 BTC; equity 10,000.00 USDT; net PnL +0.00 USDT; bot stopped; no trades yet |
| Wallet after the trades shown | 10,001.41 USDT, 0 BTC; equity 10,001.41 USDT; net PnL **+1.41 USDT** |
| Most recent visible pair | BUY at 8:46:08 PM for 0.03366949 BTC at 59,408.94 USDT (forecast +0.0038%); SELL at 8:46:10 PM at 59,410.81 USDT (forecast −0.0050%) |
| Chart snapshot | Last close 59,417.01 USDT; 20-step forecast 59,416.93 USDT (down). This is separate from the later trade-log snapshot. |
| Prediction check displayed on chart | 219 predicted candles; LSTM MAPE **0.004%**; repeat-last-close MAPE **0.003%**; latest predicted close 59,417.00 vs actual 59,417.01 |

The latest visible BUY and SELL illustrate the entry and exit rule: the model's forecast exceeded the threshold in opposite directions, and the simulated position was closed. The chart's aggregate prediction error is *higher* than the repeat-last-close baseline for this snapshot, despite the small positive paper PnL. These screenshots do not establish that the forecast is consistently better than a simple baseline or that the strategy is profitable after real trading costs.

### 1. Initial wallet before simulated trading

The starting account has 10,000.00 USDT, no BTC, no trades, and a stopped bot. The threshold field shows its default of 0.01%.

![Initial stopped paper-trading wallet with 10,000 USDT and no trades](screenshots/01-initial-wallet.png)

### 2. BTC/USDT chart and forecast

The price chart shows recent candles, the input-window markers, the 20-candle projection, and the displayed prediction check.

![BTC/USDT candlestick chart with LSTM forecast and prediction check](screenshots/02-forecast-chart.png)

### 3. Running bot and simulated trade history

The balance cards show the account after completed trades. The table lists timestamp, side, price, BTC quantity, forecast move, and post-trade balances; its newest rows contain the BUY/SELL example above.

![Paper-trading wallet, running bot, and simulated BUY/SELL trade history](screenshots/03-paper-trades.png)

### 4. Live LSTM cell

The live network shows the current input and recurrent state, gate activations, cell state, hidden state, and model output.

![Live LSTM cell with gate activations and weights](screenshots/04-live-lstm-cell.png)

### 5. Unrolled LSTM network

The network draws one recurrent cell per input time step, with the final cell connected to the forecast output.

![Unrolled network showing 20 LSTM steps and forecast output](screenshots/05-unrolled-lstm.png)

## Limitations

This is an educational browser simulation. The tiny LSTM starts with random weights and may forecast noisy short-interval prices poorly. The reference dashboard includes a prediction MAPE check against a repeat-last-close baseline; a small error alone does not establish a profitable strategy. The wallet does not model fees, spread, slippage, or persisted balances. No live trading is supported.
# BZUI-LSTM-BTCUSDT

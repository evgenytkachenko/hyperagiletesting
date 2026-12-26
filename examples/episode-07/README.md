# Checkout Lab · AI Under Test 07

This small JavaScript project reproduces two checkout failures from **Do We Still Need Developers and Quality Engineers?** The store is fictional. The code and the test results are real. The faulty rule is intentional. This experiment makes no network calls, charges no money and runs no AI model.

## Try it in a browser

[Download Checkout-Lab.html](https://github.com/evgenytkachenko/hyperagiletesting/raw/refs/heads/main/examples/episode-07/Checkout-Lab.html) and open the saved file in your browser. It works offline. If your browser displays the source, save the file with the .html extension.

1. Start on **Before coupon**. Three orders pass even though the calculation is wrong.
2. Select **Include coupon case**. The fourth order fails because shipping should be $6.
3. Select **After coupon**. The same four orders pass.
4. In **Late response**, select **Play all**. Then repeat with **Remove coupon**.
5. Use **Code & output** to inspect the JavaScript, see a recorded run or download the source ZIP.

[Compare both rules](./shipping.mjs#L2-L8) · [Read the order data](./examples.mjs#L4-L9) · [See the assertion](./shipping.test.mjs#L10-L16) · [Inspect the actual output](./run-log.txt)

The HTML includes a snapshot of the code below. If you edit the JavaScript files, use the terminal commands to test your changes.

## Run it with Node.js

Open a terminal in the folder containing `shipping.mjs`. The commands below were tested with Node.js 24. They use only built-in modules. No npm packages are required.

```sh
node replay.mjs
node --test
```

The first command prints the comparison in `run-log.txt`. The second runs four shipping tests and two timing tests. To see why the original tests missed the error, run these three commands one at a time.

| Command | Expected result |
| --- | --- |
| `node shipping.test.mjs --wrong --three` | All 3 orders pass. None uses a coupon. |
| `node shipping.test.mjs --wrong` | 3 pass, 1 fails. The program exits with status 1 to show the failure. |
| `node --test shipping.test.mjs` | All 4 orders pass with the corrected calculation. |

## Why the fourth test matters

The store offers free shipping on orders of $50 or more **after discounts**. Otherwise it charges $6. `shipping.mjs` uses cents, so 5000 means $50 and 600 means $6. The expected fees in `examples.mjs` come from the policy, independently of both calculations.

| Original price | Coupon | Expected shipping | Before coupon | After coupon |
| ---: | ---: | ---: | ---: | ---: |
| $49.99 | $0 | $6 | $6 | $6 |
| $50 | $0 | Free | Free | Free |
| $55 | $0 | Free | Free | Free |
| $55 | $10 | $6 | Free | $6 |

The last order costs $45 plus $6 shipping, or $51 before tax. The customer saves $4 compared with the $55 order. The wrong rule shows $45. Both rules agree on the first three orders.

## Why a correct calculation can still show the wrong total

`runTimeline` in `examples.mjs` sends two requests and delivers reply 2 before reply 1. Both prices are calculated correctly. The example controls the order of the replies directly so every run is reproducible. It makes no assumptions about real network speed.

The first cart accepts every reply. The corrected cart checks the revision in `acceptQuote` and ignores the older reply. Run `node --test timing.test.mjs` to verify both directions.

| Action | Total using the last reply | Total checking the revision |
| --- | ---: | ---: |
| Apply $10 coupon | $45 | $51 |
| Remove $10 coupon | $61 | $55 |

These results cover this example and the selected reply order. Evaluating an AI reviewer on these changes is a separate proposed exercise.

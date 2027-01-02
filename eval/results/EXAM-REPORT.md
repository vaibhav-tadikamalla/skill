# Final exam, full report

Made by `report.py` and `luck.py` from the raw rows. Side names: `plain`, `lean` = lean-output alone = **what thrifty ships as default**, `thrifty` = all parts on (commit b2e3707), `rivals` = Ponytail 5.4.0 + CodeGraph 1.6.7.

## Sonnet, 64 runs

| Side | Finished | Cost | Input new | Cache written | Cache read | Output | Time per run | Steps | Bugs caught | Test lines |
|---|---|---|---|---|---|---|---|---|---|---|
| plain | 16/16 | $3.448 | 222 | 517,873 | 3,360,657 | 104,017 | 88 s | 8.4 | 66/70 | 77 |
| lean | 16/16 | $1.948 | 184 | 274,015 | 2,158,970 | 63,586 | 34 s | 5.9 | 64/70 | 43 |
| thrifty | 16/16 | $1.951 | 168 | 286,866 | 2,033,794 | 59,966 | 36 s | 5.3 | 67/70 | 40 |
| rivals | 16/16 | $3.375 | 188 | 556,774 | 3,321,189 | 81,580 | 64 s | 6.4 | 63/70 | 52 |

| Task | plain | lean | thrifty | rivals |
|---|---|---|---|---|
| e1_find_options | $0.241, $0.200 | $0.182, $0.176 | $0.176, $0.203 | $0.252, $0.209 |
| e2_salt_reports | $0.211, $0.315 | $0.130, $0.154 | $0.114, $0.137 | $0.277, $0.301 |
| e3_async_close | $0.202, $0.245 | $0.125, $0.174 | $0.129, $0.129 | $0.193, $0.207 |
| e4_take_while | $0.249, $0.191 | $0.122, $0.110 | $0.138, $0.134 | $0.251, $0.183 |
| e5_reply_vary | $0.252, $0.310 | $0.160, $0.126 | $0.164, $0.126 | $0.271, $0.260 |
| e6_parser_leak | $0.141, $0.159 | $0.065, $0.065 | $0.076, $0.070 | $0.162, $0.151 |
| e7_upload_names | $0.162, $0.127 | $0.069, $0.078 | $0.089, $0.075 | $0.125, $0.151 |
| e8_sql_reports | $0.198, $0.246 | $0.115, $0.096 | $0.100, $0.091 | $0.187, $0.195 |


thrifty against plain: 43.4% cheaper (range: 32.7% cheaper to 52.0% cheaper)
rivals against plain: 2.1% cheaper (range: 7.7% dearer to 10.4% cheaper)
thrifty against lean: 0.1% dearer (range: 10.1% dearer to 9.6% cheaper)
lean against plain: 43.5% cheaper (range: 33.9% cheaper to 51.6% cheaper)
lean against rivals: 42.3% cheaper (range: 32.9% cheaper to 50.3% cheaper)
thrifty against rivals: 42.2% cheaper (range: 32.0% cheaper to 50.7% cheaper)

## Haiku, 32 runs

| Side | Finished | Cost | Input new | Cache written | Cache read | Output | Time per run | Steps | Bugs caught | Test lines |
|---|---|---|---|---|---|---|---|---|---|---|
| plain | 16/16 | $0.397 | 608 | 666,656 | 12,066,747 | 286,140 | 117 s | 24.5 | 61/70 | 140 |
| thrifty | 16/16 | $0.356 | 526 | 627,324 | 10,455,578 | 251,656 | 101 s | 23.2 | 65/70 | 82 |

| Task | plain | thrifty |
|---|---|---|
| e1_find_options | $0.027, $0.033 | $0.021, $0.030 |
| e2_salt_reports | $0.020, $0.023 | $0.019, $0.019 |
| e3_async_close | $0.033, $0.029 | $0.028, $0.030 |
| e4_take_while | $0.028, $0.024 | $0.026, $0.024 |
| e5_reply_vary | $0.036, $0.029 | $0.037, $0.024 |
| e6_parser_leak | $0.013, $0.015 | $0.011, $0.011 |
| e7_upload_names | $0.015, $0.014 | $0.022, $0.014 |
| e8_sql_reports | $0.024, $0.033 | $0.020, $0.020 |


thrifty against plain: 10.4% cheaper (range: 1.4% dearer to 21.1% cheaper)

## Is it luck? Sonnet, lean against plain

All tasks: 43.5% cheaper

| Task | lean | plain | Change | Saving without this task |
|---|---|---|---|---|
| e1_find_options | $0.179 | $0.221 | 18.9% cheaper | 47.1% cheaper |
| e2_salt_reports | $0.142 | $0.263 | 46.0% cheaper | 43.0% cheaper |
| e3_async_close | $0.149 | $0.224 | 33.2% cheaper | 45.0% cheaper |
| e4_take_while | $0.116 | $0.220 | 47.2% cheaper | 43.0% cheaper |
| e5_reply_vary | $0.143 | $0.281 | 49.1% cheaper | 42.4% cheaper |
| e6_parser_leak | $0.065 | $0.150 | 56.4% cheaper | 42.3% cheaper |
| e7_upload_names | $0.073 | $0.144 | 49.2% cheaper | 43.0% cheaper |
| e8_sql_reports | $0.106 | $0.222 | 52.3% cheaper | 42.2% cheaper |

Without the two best tasks (e5_reply_vary, e8_sql_reports): 40.6% cheaper
Middle task: 48.1% cheaper. lean is cheaper in 8 of 8 tasks
If both were the same and only luck decided which side is cheaper in each task, a saving this large would come up in 1 of 256 cases (p = 0.004)
large projects: 36.7% cheaper
small projects: 51.4% cheaper
first runs only: 41.5% cheaper, second runs only: 45.3% cheaper

## Is it luck? Sonnet, lean against rivals

All tasks: 42.3% cheaper

| Task | lean | rivals | Change | Saving without this task |
|---|---|---|---|---|
| e1_find_options | $0.179 | $0.230 | 22.2% cheaper | 45.5% cheaper |
| e2_salt_reports | $0.142 | $0.289 | 50.9% cheaper | 40.5% cheaper |
| e3_async_close | $0.149 | $0.200 | 25.4% cheaper | 44.6% cheaper |
| e4_take_while | $0.116 | $0.217 | 46.5% cheaper | 41.7% cheaper |
| e5_reply_vary | $0.143 | $0.265 | 46.1% cheaper | 41.6% cheaper |
| e6_parser_leak | $0.065 | $0.157 | 58.4% cheaper | 40.6% cheaper |
| e7_upload_names | $0.073 | $0.138 | 46.8% cheaper | 41.9% cheaper |
| e8_sql_reports | $0.106 | $0.191 | 44.6% cheaper | 42.0% cheaper |

Without the two best tasks (e2_salt_reports, e6_parser_leak): 38.2% cheaper
Middle task: 46.3% cheaper. lean is cheaper in 8 of 8 tasks
If both were the same and only luck decided which side is cheaper in each task, a saving this large would come up in 1 of 256 cases (p = 0.004)
large projects: 37.4% cheaper
small projects: 48.4% cheaper
first runs only: 43.7% cheaper, second runs only: 40.8% cheaper

## Is it luck? Sonnet, thrifty against plain

All tasks: 43.4% cheaper

| Task | thrifty | plain | Change | Saving without this task |
|---|---|---|---|---|
| e1_find_options | $0.190 | $0.221 | 14.1% cheaper | 47.7% cheaper |
| e2_salt_reports | $0.126 | $0.263 | 52.1% cheaper | 41.9% cheaper |
| e3_async_close | $0.129 | $0.224 | 42.3% cheaper | 43.6% cheaper |
| e4_take_while | $0.136 | $0.220 | 38.2% cheaper | 44.2% cheaper |
| e5_reply_vary | $0.145 | $0.281 | 48.5% cheaper | 42.4% cheaper |
| e6_parser_leak | $0.073 | $0.150 | 51.4% cheaper | 42.7% cheaper |
| e7_upload_names | $0.082 | $0.144 | 43.4% cheaper | 43.4% cheaper |
| e8_sql_reports | $0.096 | $0.222 | 56.9% cheaper | 41.4% cheaper |

Without the two best tasks (e2_salt_reports, e8_sql_reports): 39.2% cheaper
Middle task: 45.9% cheaper. thrifty is cheaper in 8 of 8 tasks
If both were the same and only luck decided which side is cheaper in each task, a saving this large would come up in 1 of 256 cases (p = 0.004)
large projects: 37.4% cheaper
small projects: 50.4% cheaper
first runs only: 40.5% cheaper, second runs only: 46.1% cheaper

## Is it luck? Sonnet, thrifty against rivals

All tasks: 42.2% cheaper

| Task | thrifty | rivals | Change | Saving without this task |
|---|---|---|---|---|
| e1_find_options | $0.190 | $0.230 | 17.6% cheaper | 46.1% cheaper |
| e2_salt_reports | $0.126 | $0.289 | 56.5% cheaper | 39.3% cheaper |
| e3_async_close | $0.129 | $0.200 | 35.6% cheaper | 43.1% cheaper |
| e4_take_while | $0.136 | $0.217 | 37.4% cheaper | 42.9% cheaper |
| e5_reply_vary | $0.145 | $0.265 | 45.4% cheaper | 41.6% cheaper |
| e6_parser_leak | $0.073 | $0.157 | 53.6% cheaper | 41.0% cheaper |
| e7_upload_names | $0.082 | $0.138 | 40.7% cheaper | 42.3% cheaper |
| e8_sql_reports | $0.096 | $0.191 | 49.9% cheaper | 41.2% cheaper |

Without the two best tasks (e2_salt_reports, e6_parser_leak): 37.5% cheaper
Middle task: 43.1% cheaper. thrifty is cheaper in 8 of 8 tasks
If both were the same and only luck decided which side is cheaper in each task, a saving this large would come up in 1 of 256 cases (p = 0.004)
large projects: 38.0% cheaper
small projects: 47.4% cheaper
first runs only: 42.7% cheaper, second runs only: 41.7% cheaper

## Is it luck? Sonnet, thrifty against lean

All tasks: 0.1% dearer

| Task | thrifty | lean | Change | Saving without this task |
|---|---|---|---|---|
| e1_find_options | $0.190 | $0.179 | 5.9% dearer | 1.2% cheaper |
| e2_salt_reports | $0.126 | $0.142 | 11.3% cheaper | 2.1% dearer |
| e3_async_close | $0.129 | $0.149 | 13.7% cheaper | 2.6% dearer |
| e4_take_while | $0.136 | $0.116 | 17.1% dearer | 2.2% cheaper |
| e5_reply_vary | $0.145 | $0.143 | 1.2% dearer | 0.1% cheaper |
| e6_parser_leak | $0.073 | $0.065 | 11.5% dearer | 0.7% cheaper |
| e7_upload_names | $0.082 | $0.073 | 11.5% dearer | 0.8% cheaper |
| e8_sql_reports | $0.096 | $0.106 | 9.6% cheaper | 1.3% dearer |

Without the two best tasks (e2_salt_reports, e3_async_close): 5.6% dearer
Middle task: 3.6% dearer. thrifty is cheaper in 3 of 8 tasks
If both were the same and only luck decided which side is cheaper in each task, a saving this large would come up in 133 of 256 cases (p = 0.520)
large projects: 1.1% cheaper
small projects: 2.0% dearer
first runs only: 1.8% dearer, second runs only: 1.5% cheaper

## Is it luck? Haiku, thrifty against plain

All tasks: 10.4% cheaper

| Task | thrifty | plain | Change | Saving without this task |
|---|---|---|---|---|
| e1_find_options | $0.026 | $0.030 | 14.7% cheaper | 9.6% cheaper |
| e2_salt_reports | $0.019 | $0.021 | 11.2% cheaper | 10.3% cheaper |
| e3_async_close | $0.029 | $0.031 | 6.3% cheaper | 11.1% cheaper |
| e4_take_while | $0.025 | $0.026 | 3.1% cheaper | 11.5% cheaper |
| e5_reply_vary | $0.030 | $0.033 | 7.2% cheaper | 11.0% cheaper |
| e6_parser_leak | $0.011 | $0.014 | 22.7% cheaper | 9.4% cheaper |
| e7_upload_names | $0.018 | $0.015 | 20.3% dearer | 12.9% cheaper |
| e8_sql_reports | $0.020 | $0.028 | 29.9% cheaper | 7.1% cheaper |

Without the two best tasks (e1_find_options, e8_sql_reports): 5.5% cheaper
Middle task: 9.2% cheaper. thrifty is cheaper in 7 of 8 tasks
If both were the same and only luck decided which side is cheaper in each task, a saving this large would come up in 7 of 256 cases (p = 0.027)
large projects: 8.8% cheaper
small projects: 12.3% cheaper
first runs only: 6.9% cheaper, second runs only: 13.8% cheaper

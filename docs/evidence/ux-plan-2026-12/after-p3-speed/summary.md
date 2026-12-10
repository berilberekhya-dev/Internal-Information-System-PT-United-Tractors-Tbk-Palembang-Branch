# P3.3 sebelum/sesudah (QA 8090)

| Skenario (median ms) | Sebelum | Sesudah | Sesudah, putaran 2 |
|---|---|---|---|
| Buka `/` sampai dapat dipakai | 1784 | 1781 | 1779 |
| Sign In sampai formulir dapat diisi | 385 | 883 | 393 |
| Login sampai Beranda | 1032 | 901 | 974 |
| `GET /health` | 266 | 66 | 79 |
| Byte unduhan landing | 2.29 MB | 1.01 MB | 1.01 MB |
| Navigasi 13 rute, median (rentang) | 376 (336–970) | 400 (338–934) | 400 (328–832) |
| Navigasi setelah 300 ms hover (prefetch) | tidak diukur (sebelum prefetch, hover tidak memuat apa pun) | 124 (87–536) | |

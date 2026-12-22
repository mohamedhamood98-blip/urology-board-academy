# Campbell-Walsh 11 SQL import — split files

The original consolidated import was split at complete PostgreSQL DO-block boundaries into 32 independently executable SQL files. Each part has its own BEGIN/COMMIT transaction. Run the files in numerical order, one at a time, in the Supabase SQL Editor.

Files:
- [Part 01](./campbell_11_part_01.sql)
- [Part 02](./campbell_11_part_02.sql)
- [Part 03](./campbell_11_part_03.sql)
- [Part 04](./campbell_11_part_04.sql)
- [Part 05](./campbell_11_part_05.sql)
- [Part 06](./campbell_11_part_06.sql)
- [Part 07](./campbell_11_part_07.sql)
- [Part 08](./campbell_11_part_08.sql)
- [Part 09](./campbell_11_part_09.sql)
- [Part 10](./campbell_11_part_10.sql)
- [Part 11](./campbell_11_part_11.sql)
- [Part 12](./campbell_11_part_12.sql)
- [Part 13](./campbell_11_part_13.sql)
- [Part 14](./campbell_11_part_14.sql)
- [Part 15](./campbell_11_part_15.sql)
- [Part 16](./campbell_11_part_16.sql)
- [Part 17](./campbell_11_part_17.sql)
- [Part 18](./campbell_11_part_18.sql)
- [Part 19](./campbell_11_part_19.sql)
- [Part 20](./campbell_11_part_20.sql)
- [Part 21](./campbell_11_part_21.sql)
- [Part 22](./campbell_11_part_22.sql)
- [Part 23](./campbell_11_part_23.sql)
- [Part 24](./campbell_11_part_24.sql)
- [Part 25](./campbell_11_part_25.sql)
- [Part 26](./campbell_11_part_26.sql)
- [Part 27](./campbell_11_part_27.sql)
- [Part 28](./campbell_11_part_28.sql)
- [Part 29](./campbell_11_part_29.sql)
- [Part 30](./campbell_11_part_30.sql)
- [Part 31](./campbell_11_part_31.sql)
- [Part 32](./campbell_11_part_32.sql)

Notes:
- Do not run the original consolidated file together with these parts.
- Do not run multiple parts concurrently; run Part 01 through Part 32 in order.
- The original import's chapter/question duplicate checks are retained.
- A successful run of a part commits that part. If a part fails, fix the reported error and rerun that same part before continuing.

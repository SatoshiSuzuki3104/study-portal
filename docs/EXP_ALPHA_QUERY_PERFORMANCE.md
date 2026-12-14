# EXP-alpha query performance pass

Baseline 369f028ec1e3ed353cda31311d09d19af36bcb13. Search now retains
normalized titles and stable identity strings in the in-memory index and
normalizes each query once. Recall caches date-validation results within
one invocation and reuses candidate identity keys during sorting.
No persistent cache, index format, network operation or dependency added.

Measured in an isolated JavaScript evaluator, loading the branch source
with module imports/exports stripped solely for the evaluator. Synthetic
10000 qualification rows, alternating before/after execution, 16 iterations
per operation and version, median in milliseconds (clock resolution 1 ms):

| Operation | Before | After |
| --- | ---: | ---: |
| Search | 33.5 | 14.5 |
| Recall | 61 | 23 |

The differential harness compared 40 deterministic fixture variants,
3 recall modes and 5 search queries with paging: 320 exact JSON comparisons
matched. These are core operations only, not browser, actual host projection,
physical device, total UI response or production performance measurements.
The two regression groups added here cover replacement/paging, invalid dates,
deduplication and priority. Latest formal CI remains required.

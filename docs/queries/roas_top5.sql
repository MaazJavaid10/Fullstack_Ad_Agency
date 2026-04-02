-- Top 5 campaigns by ROAS (revenue / spend) per client — non-deleted rows only.
WITH roas AS (
  SELECT
    client,
    id,
    name,
    revenue / NULLIF(spend, 0) AS roas
  FROM campaigns
  WHERE deleted_at IS NULL AND spend > 0
),
ranked AS (
  SELECT
    client,
    id,
    name,
    roas,
    ROW_NUMBER() OVER (PARTITION BY client ORDER BY roas DESC) AS rn
  FROM roas
)
SELECT client, id, name, roas
FROM ranked
WHERE rn <= 5
ORDER BY client, roas DESC;

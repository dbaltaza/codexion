CREATE TABLE IF NOT EXISTS k4_example (
    citizenid VARCHAR(50) NOT NULL,
    spent     INT NOT NULL DEFAULT 0,
    PRIMARY KEY (citizenid)
);

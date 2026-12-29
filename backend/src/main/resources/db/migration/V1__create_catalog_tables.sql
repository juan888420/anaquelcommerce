CREATE TABLE category (
    id   bigint GENERATED ALWAYS AS IDENTITY,
    name varchar(100) NOT NULL,
    slug varchar(100) NOT NULL,
    CONSTRAINT pk_category PRIMARY KEY (id),
    CONSTRAINT uk_category_slug UNIQUE (slug)
);

CREATE TABLE product (
    id          bigint GENERATED ALWAYS AS IDENTITY,
    name        varchar(200)   NOT NULL,
    slug        varchar(200)   NOT NULL,
    description text,
    price       numeric(10, 2) NOT NULL,
    image_url   varchar(500),
    category_id bigint         NOT NULL,
    created_at  timestamptz    NOT NULL DEFAULT now(),
    CONSTRAINT pk_product PRIMARY KEY (id),
    CONSTRAINT uk_product_slug UNIQUE (slug),
    CONSTRAINT ck_product_price_non_negative CHECK (price >= 0),
    CONSTRAINT fk_product_category FOREIGN KEY (category_id) REFERENCES category (id)
);

-- PostgreSQL does not index foreign keys automatically; filtering products by category needs it.
CREATE INDEX idx_product_category_id ON product (category_id);

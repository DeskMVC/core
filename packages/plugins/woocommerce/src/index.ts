import Client from "@woocommerce/woocommerce-rest-api";

export const WooCommerce = typeof Client === "function" ? Client : (Client as { default: typeof Client }).default;

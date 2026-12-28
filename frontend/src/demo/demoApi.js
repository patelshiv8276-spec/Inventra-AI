
import { AxiosError } from "axios";

import { demoUser } from "./demoData";
import {
  getDemoModelInformation,
  generateDemoForecast
} from "./demoForecastService";

import {
  getCategories,
  getProducts,
  addProduct,
  updateStock,
  archiveProduct,
  getSales,
  recordSale,
  getLowStockProducts,
  getStatistics
} from "./demoService";


export async function demoAdapter(config) {

  const method = (config.method || "get").toUpperCase();

  const url = new URL(
    config.url || "/",
    "http://demo.local"
  );

  const path = url.pathname.replace(/\/+$/, "") || "/";

  let payload = config.data || {};

  let result;

  let status = 200;


  try {

    if (typeof payload === "string") {
      payload = JSON.parse(payload);
    }


    // Authentication profile
    if (method === "GET" && path === "/auth/me") {

      result = { ...demoUser };

    }

    // Categories
    else if (method === "GET" && path === "/categories") {

      result = getCategories();

    }

    // Products
    else if (method === "GET" && path === "/products") {

      result = getProducts();

    }

    // Product search
    else if (
      method === "GET" &&
      path === "/products/search"
    ) {

      const query = String(
        config.params?.name ??
        config.params?.query ??
        config.params?.q ??
        url.searchParams.get("name") ??
        url.searchParams.get("q") ??
        ""
      ).toLowerCase();

      result = getProducts().filter(
        product =>
          product.name.toLowerCase().includes(query) ||
          product.sku.toLowerCase().includes(query)
      );

    }

    // Low-stock products
    else if (
      method === "GET" &&
      path === "/products/low-stock"
    ) {

      result = getLowStockProducts();

    }

    // Add product
    else if (method === "POST" && path === "/products") {

      result = addProduct(payload);

      status = 201;

    }

    // Update stock
    else if (
      method === "PATCH" &&
      /^\/products\/\d+\/stock$/.test(path)
    ) {

      const productId = Number(path.split("/")[2]);

      result = updateStock(
        productId,
        payload.quantity
      );

    }

    // Retrieve individual product
    else if (
      method === "GET" &&
      /^\/products\/\d+$/.test(path)
    ) {

      const productId = Number(path.split("/")[2]);

      result = getProducts().find(
        product => product.id === productId
      );

      if (!result) {

        status = 404;

        throw new Error("Product not found.");

      }

    }

    // Archive product
    else if (
      method === "DELETE" &&
      /^\/products\/\d+$/.test(path)
    ) {

      const productId = Number(path.split("/")[2]);

      result = archiveProduct(productId);

    }

    // Retrieve sales
    else if (method === "GET" && path === "/sales") {

      result = getSales();

    }

    // Record sale
    else if (method === "POST" && path === "/sales") {

      result = recordSale(payload);

      status = 201;

    }

    // Dashboard statistics
    else if (
      method === "GET" &&
      path === "/statistics"
    ) {

      result = getStatistics();

    }

    // Forecast model information
    else if (
      method === "GET" &&
      path === "/forecast/model-info"
    ) {

      result = getDemoModelInformation();

    }

    // Product forecast
    else if (
      method === "GET" &&
      /^\/forecast\/\d+$/.test(path)
    ) {

      const productId = Number(
        path.split("/")[2]
      );

      const days = Number(
        config.params?.days ??
        url.searchParams.get("days") ??
        30
      );

      result = generateDemoForecast(
        productId,
        days
      );

    }

    // Block unsupported requests
    else {

      status = 403;

      throw new Error(
        "This operation is unavailable in demo mode."
      );

    }


    return {

      data: result,

      status,

      statusText: status === 201 ? "Created" : "OK",

      headers: {},

      config,

      request: null

    };


  } catch (error) {

    const errorStatus = status >= 400 ? status : 400;

    const response = {

      data: {
        detail: error.message
      },

      status: errorStatus,

      statusText: "Demo request failed",

      headers: {},

      config,

      request: null

    };

    throw new AxiosError(

      error.message,

      AxiosError.ERR_BAD_REQUEST,

      config,

      null,

      response

    );

  }

}

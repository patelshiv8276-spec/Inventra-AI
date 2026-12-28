
import axios from "axios";

import { isDemoMode } from "../demo/demoStorage";

import { demoAdapter } from "../demo/demoApi";


const api = axios.create({

  baseURL:
    import.meta.env.VITE_API_URL ||
    "http://127.0.0.1:8000",

  headers: {
    "Content-Type": "application/json"
  }

});


api.interceptors.request.use(config => {

  // Demo requests stay inside the browser
  if (isDemoMode()) {

    sessionStorage.removeItem(
      "inventra_access_token"
    );

    delete config.headers.Authorization;

    config.adapter = demoAdapter;

    return config;

  }


  // Normal authenticated backend requests
  const token = sessionStorage.getItem(
    "inventra_access_token"
  );

  if (token) {

    config.headers.Authorization =
      `Bearer ${token}`;

  }

  return config;

});


api.interceptors.response.use(

  response => response,

  error => {

    const isLoginRequest =
      error.config?.url === "/auth/login";

    if (
      !isDemoMode() &&
      error.response?.status === 401 &&
      !isLoginRequest
    ) {

      sessionStorage.removeItem(
        "inventra_access_token"
      );

      window.dispatchEvent(
        new Event("inventra:unauthorized")
      );

    }

    return Promise.reject(error);

  }

);


export default api;

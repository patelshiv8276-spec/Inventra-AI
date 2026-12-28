
import { createDemoData } from "./demoData";

const DEMO_MODE_KEY = "inventra_demo_mode";
const DEMO_DATA_KEY = "inventra_demo_data";

// Check whether demo mode is active
export function isDemoMode() {
  return sessionStorage.getItem(DEMO_MODE_KEY) === "true";
}

// Start a fresh demo session
export function startDemo() {
  const data = createDemoData();

  sessionStorage.setItem(DEMO_DATA_KEY, JSON.stringify(data));
  sessionStorage.setItem(DEMO_MODE_KEY, "true");

  return data;
}

// Retrieve temporary demo data
export function getDemoData() {
  if (!isDemoMode()) {
    throw new Error("Demo mode is not active.");
  }

  const storedData = sessionStorage.getItem(DEMO_DATA_KEY);

  if (storedData) {
    try {
      return JSON.parse(storedData);
    } catch {
      return resetDemoData();
    }
  }

  return resetDemoData();
}

// Save changes temporarily
export function saveDemoData(data) {
  if (!isDemoMode()) {
    throw new Error("Demo mode is not active.");
  }

  sessionStorage.setItem(
    DEMO_DATA_KEY,
    JSON.stringify(data)
  );

  return data;
}

// Restore the original demo dataset
export function resetDemoData() {
  return saveDemoData(createDemoData());
}

// Exit demo mode and remove temporary data
export function stopDemo() {
  sessionStorage.removeItem(DEMO_MODE_KEY);
  sessionStorage.removeItem(DEMO_DATA_KEY);
}

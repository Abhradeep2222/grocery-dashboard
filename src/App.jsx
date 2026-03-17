import { Toaster } from "sonner";
import GroceryDashboard from "./components/GroceryDashboard";
import "./App.css";

function App() {
  return (
    <>
      <Toaster position="top-right" richColors />
      <GroceryDashboard />
    </>
  );
}

export default App;

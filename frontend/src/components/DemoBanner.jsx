
import { ShieldCheck, RotateCcw } from "lucide-react";

import { useAuth } from "../context/AuthContext";


export default function DemoBanner() {

  const { isDemo, resetDemo } = useAuth();


  if (!isDemo) return null;


  function handleReset() {

    const confirmed = window.confirm(
      "Reset the demo? All temporary changes will be removed."
    );

    if (confirmed) {

      resetDemo();

    }

  }


  return (

    <div className="demo-banner">

      <div className="demo-banner-content">

        <ShieldCheck size={25} />

        <div>

          <strong>Interactive Demo Mode</strong>

          <p>
            Explore Inventra AI freely. Your changes are
            temporary and will not affect the live database.
          </p>

        </div>

      </div>

      <button
        type="button"
        className="demo-reset-button"
        onClick={handleReset}
      >

        <RotateCcw size={17} />

        Reset Demo

      </button>

    </div>

  );

}

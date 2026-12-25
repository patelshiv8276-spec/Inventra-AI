
import {
  Boxes,
  Package,
  BrainCircuit,
  BarChart3,
  ShieldCheck
} from "lucide-react";


export default function AuthLayout({ children }) {

  return (

    <div className="auth-layout">

      <div className="auth-brand-panel">

        <div className="auth-logo">

          <Boxes size={38} />

          <h1>Inventra AI</h1>

        </div>


        <div className="auth-brand-content">

          <h2>
            Smarter inventory.
            <br />
            Better decisions.
          </h2>

          <p>
            AI-powered inventory management
            for modern businesses.
          </p>


          <div className="auth-features">

            <div>
              <Package size={23} />
              Inventory Management
            </div>

            <div>
              <BrainCircuit size={23} />
              AI Demand Forecasting
            </div>

            <div>
              <BarChart3 size={23} />
              Business Analytics
            </div>

            <div>
              <ShieldCheck size={23} />
              Secure Account Access
            </div>

          </div>

        </div>


        <div className="auth-brand-footer">

          Inventra AI · Version 1.0.0

        </div>

      </div>


      <div className="auth-form-panel">

        <div className="auth-form-container">

          {children}

        </div>

      </div>

    </div>

  );

}

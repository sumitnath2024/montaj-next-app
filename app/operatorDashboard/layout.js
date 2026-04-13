// app/operator/layout.js
import { OperatorProviders } from '../operatorDashboard/OperatorProviders';
import OperatorDashboard from '../operatorDashboard/OperatorDashboard';

export default function OperatorLayout({ children }) {
  return (
    <OperatorProviders>
      <OperatorDashboard>
        {children}
      </OperatorDashboard>
    </OperatorProviders>
  );
}
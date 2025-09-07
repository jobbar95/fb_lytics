"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";

export default function Onboarding() {
  const { data: session } = useSession();
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [facebookConnected, setFacebookConnected] = useState(false);

  const handleFacebookConnect = () => {
    // In a real app, this would initiate OAuth flow
    // For now, just simulate
    setFacebookConnected(true);
    setStep(2);
  };

  const handleComplete = () => {
    // Mark onboarding as complete
    router.push("/dashboard");
  };

  if (!session) {
    return <div>Loading...</div>;
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900">
          Welcome to FB_lytics
        </h2>
        <p className="mt-2 text-center text-sm text-gray-600">
          Let's get you set up in just a few steps
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-4 shadow sm:rounded-lg sm:px-10">
          {step === 1 && (
            <div>
              <h3 className="text-lg font-medium text-gray-900 mb-4">
                Step 1: Connect your Facebook Account
              </h3>
              <p className="text-sm text-gray-600 mb-6">
                Connect your Facebook account to access your marketing data.
              </p>
              <button
                onClick={handleFacebookConnect}
                className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
              >
                Connect Facebook Account
              </button>
            </div>
          )}

          {step === 2 && (
            <div>
              <h3 className="text-lg font-medium text-gray-900 mb-4">
                Step 2: Select Pages and Ad Accounts
              </h3>
              <p className="text-sm text-gray-600 mb-6">
                Choose the Facebook Pages and Ad Accounts you want to analyze.
              </p>
              <div className="space-y-3">
                <div className="flex items-center">
                  <input
                    id="page1"
                    name="pages"
                    type="checkbox"
                    className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
                  />
                  <label htmlFor="page1" className="ml-2 block text-sm text-gray-900">
                    My Business Page
                  </label>
                </div>
                <div className="flex items-center">
                  <input
                    id="adaccount1"
                    name="adaccounts"
                    type="checkbox"
                    className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
                  />
                  <label htmlFor="adaccount1" className="ml-2 block text-sm text-gray-900">
                    Main Ad Account
                  </label>
                </div>
              </div>
              <button
                onClick={handleComplete}
                className="mt-6 w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
              >
                Complete Setup
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
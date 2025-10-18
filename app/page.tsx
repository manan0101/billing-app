"use client";
import React, { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import jsQR from "jsqr";

const products = [
  { id: "1", name: "Apple", price: 50 },
  { id: "2", name: "Banana", price: 30 },
  { id: "3", name: "Milk", price: 60 },
  { id: "4", name: "Bread", price: 40 },
  { id: "5", name: "Butter", price: 80 },
];

interface BillItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
}

export default function BillingApp() {
  const [billItems, setBillItems] = useState<BillItem[]>([]);
  const [showScanner, setShowScanner] = useState(false);
  const [manualProduct, setManualProduct] = useState("");
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [cameraActive, setCameraActive] = useState(false);

  // ✅ Start Camera
  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        setCameraActive(true);
      }
    } catch (error) {
      console.error("Camera error:", error);
      alert("Failed to access camera. Please allow camera permissions.");
    }
  };

  // ✅ Stop Camera
  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach((track) => track.stop());
      videoRef.current.srcObject = null;
      setCameraActive(false);
    }
  };

  // ✅ When QR Scanner Opens
  useEffect(() => {
    if (showScanner) {
      startCamera();
    } else {
      stopCamera();
    }
  }, [showScanner]);

  // ✅ QR Scanning Loop
  useEffect(() => {
    let scanInterval: NodeJS.Timeout;

    const scanFrame = () => {
      if (!videoRef.current || !cameraActive) return;
      const video = videoRef.current;
      const canvas = document.createElement("canvas");
      const context = canvas.getContext("2d");
      if (!context) return;

      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      context.drawImage(video, 0, 0, canvas.width, canvas.height);

      const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
      const code = jsQR(imageData.data, canvas.width, canvas.height);

      if (code && code.data) {
        simulateScanResult(code.data.trim());
      } else {
        scanInterval = setTimeout(scanFrame, 400);
      }
    };

    if (showScanner && cameraActive) {
      scanInterval = setTimeout(scanFrame, 1000);
    }

    return () => clearTimeout(scanInterval);
  }, [showScanner, cameraActive]);

  // ✅ Simulate QR Scan Result
  const simulateScanResult = (productId: string) => {
    const product = products.find((p) => p.id === productId);
    if (product) {
      setBillItems((prev) => {
        const existing = prev.find((item) => item.id === product.id);
        if (existing) {
          return prev.map((item) =>
            item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
          );
        }
        return [...prev, { ...product, quantity: 1 }];
      });
      alert(`✅ ${product.name} added to bill`);
      setShowScanner(false);
      stopCamera();
    } else {
      console.warn("Unknown QR:", productId);
    }
  };

  // ✅ Add Product Manually
  const addProductManually = () => {
    const product = products.find((p) => p.id === manualProduct);
    if (product) {
      setBillItems((prev) => {
        const existing = prev.find((item) => item.id === product.id);
        if (existing) {
          return prev.map((item) =>
            item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
          );
        }
        return [...prev, { ...product, quantity: 1 }];
      });
      setManualProduct("");
    } else {
      alert("❌ Invalid Product ID");
    }
  };

  // ✅ Bill Totals
  const totalAmount = billItems.reduce((sum, item) => sum + item.price * item.quantity, 0);

  // ✅ Generate PDF Bill
  const generateBill = () => {
    const billText = `
      Customer Bill
      ----------------------------
      ${billItems
        .map((item) => `${item.name} x ${item.quantity} = ₹${item.price * item.quantity}`)
        .join("\n")}
      ----------------------------
      Total: ₹${totalAmount}
    `;

    const blob = new Blob([billText], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "bill.txt";
    link.click();
  };

  return (
    <div className="p-6 max-w-lg mx-auto space-y-6">
      <h1 className="text-3xl font-bold text-center mb-4">🧾 Smart Billing System</h1>

      {/* QR Scan & Manual Entry */}
      <Card className="p-4 space-y-3 text-center">
        <Button onClick={() => setShowScanner(true)}>📷 Scan QR</Button>

        <div className="flex items-center justify-center space-x-2">
          <Input
            placeholder="Enter Product ID (1–5)"
            value={manualProduct}
            onChange={(e) => setManualProduct(e.target.value)}
          />
          <Button onClick={addProductManually}>Add</Button>
        </div>
      </Card>

      {/* Bill List */}
      <Card className="p-4">
        <h2 className="text-xl font-semibold mb-3">🛒 Current Bill</h2>
        <CardContent>
          {billItems.length === 0 ? (
            <p className="text-gray-500 text-center">No products added yet.</p>
          ) : (
            <ul className="space-y-2">
              {billItems.map((item) => (
                <li
                  key={item.id}
                  className="flex justify-between border-b pb-1 text-sm font-medium"
                >
                  <span>{item.name}</span>
                  <span>
                    ₹{item.price} × {item.quantity} = ₹{item.price * item.quantity}
                  </span>
                </li>
              ))}
            </ul>
          )}
          <hr className="my-3" />
          <p className="text-lg font-bold text-right">Total: ₹{totalAmount}</p>
        </CardContent>
      </Card>

      {/* Generate Bill */}
      <Button className="w-full" onClick={generateBill} disabled={!billItems.length}>
        💰 Generate Bill
      </Button>

      {/* QR Scanner Modal */}
      {showScanner && (
        <div className="fixed inset-0 bg-black bg-opacity-80 flex flex-col items-center justify-center z-50">
          <video ref={videoRef} autoPlay playsInline className="w-80 rounded-xl shadow-lg" />
          <Button className="mt-4 bg-red-500 hover:bg-red-600" onClick={() => setShowScanner(false)}>
            ❌ Close Scanner
          </Button>
        </div>
      )}
    </div>
  );
}

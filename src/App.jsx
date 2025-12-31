import React, { useState } from 'react';
import axios from 'axios';
import { Upload, Image as ImageIcon, AlertCircle, CheckCircle, Loader2 } from 'lucide-react';

function App() {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [viewType, setViewType] = useState('axial');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      setFile(selectedFile);
      setPreview(URL.createObjectURL(selectedFile));
      setResult(null);
      setError(null);
    }
  };

  const handleViewTypeChange = (type) => {
    setViewType(type);
    setResult(null); // Clear previous results if view type changes
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file) {
      setError("Please select an image first.");
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    const formData = new FormData();
    formData.append('file', file);
    formData.append('view_type', viewType);

    try {
      const response = await axios.post('http://localhost:8000/predict', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      setResult(response.data);
    } catch (err) {
      console.error("Error uploading file:", err);
      setError(err.response?.data?.detail || "An error occurred during analysis. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-white text-black font-sans selection:bg-black selection:text-white">
      <div className="container mx-auto px-4 py-12 max-w-5xl">
        <header className="mb-16 text-center">
          <h1 className="text-4xl md:text-5xl font-light tracking-tight mb-4 text-black">
            Kidney Abnormality Detection
          </h1>
          <p className="text-gray-500 text-lg max-w-2xl mx-auto font-light">
            Upload CT scans to detect kidney abnormalities.
          </p>
        </header>

        <main className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-start">
          {/* Upload Section */}
          <div className="bg-white">
            <h2 className="text-xl font-medium mb-6 flex items-center gap-2 border-b border-black pb-2">
              <Upload className="w-5 h-5 text-black" />
              Upload Scan
            </h2>

            <form onSubmit={handleSubmit} className="space-y-6">
              {/* View Type Selection */}
              <div className="grid grid-cols-2 gap-4">
                <button
                  type="button"
                  onClick={() => handleViewTypeChange('axial')}
                  className={`py-3 px-4 border transition-all duration-200 ${
                    viewType === 'axial'
                      ? 'bg-black text-white border-black'
                      : 'bg-white text-gray-500 border-gray-200 hover:border-black hover:text-black'
                  }`}
                >
                  Axial View
                </button>
                <button
                  type="button"
                  onClick={() => handleViewTypeChange('coronal')}
                  className={`py-3 px-4 border transition-all duration-200 ${
                    viewType === 'coronal'
                      ? 'bg-black text-white border-black'
                      : 'bg-white text-gray-500 border-gray-200 hover:border-black hover:text-black'
                  }`}
                >
                  Coronal View
                </button>
              </div>

              {/* File Input */}
              <div className="relative group">
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                />
                <div className={`border border-dashed p-8 text-center transition-colors duration-200 ${
                  file ? 'border-black bg-gray-50' : 'border-gray-300 hover:border-black bg-white'
                }`}>
                  {preview ? (
                    <div className="relative aspect-video w-full overflow-hidden">
                      <img 
                        src={preview} 
                        alt="Preview" 
                        className="w-full h-full object-contain grayscale"
                      />
                    </div>
                  ) : (
                    <div className="flex flex-col items-center gap-3 py-8">
                      <div className="p-4 border border-gray-200 rounded-full">
                        <ImageIcon className="w-6 h-6 text-gray-400" />
                      </div>
                      <div>
                        <p className="text-lg font-light text-black">Click or drag to upload</p>
                        <p className="text-xs text-gray-400 mt-1 uppercase tracking-wider">JPG, PNG, DICOM</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <button
                type="submit"
                disabled={!file || loading}
                className={`w-full py-4 px-6 font-medium text-lg transition-all duration-200 flex items-center justify-center gap-2 border ${
                  !file || loading
                    ? 'bg-gray-100 text-gray-400 border-gray-100 cursor-not-allowed'
                    : 'bg-black text-white border-black hover:bg-white hover:text-black'
                }`}
              >
                {loading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Analyzing...
                  </>
                ) : (
                  <>
                    Analyze Scan
                  </>
                )}
              </button>
            </form>

            {error && (
              <div className="mt-6 p-4 border border-black flex items-start gap-3 text-black">
                <AlertCircle className="w-5 h-5 mt-0.5 flex-shrink-0" />
                <p>{error}</p>
              </div>
            )}
          </div>

          {/* Results Section */}
          <div className="space-y-6">
            {result ? (
              <div className="bg-white animate-in fade-in slide-in-from-bottom-4 duration-500">
                <h2 className="text-xl font-medium mb-6 flex items-center gap-2 border-b border-black pb-2">
                  <CheckCircle className="w-5 h-5 text-black" />
                  Analysis Results
                </h2>
                
                <div className="space-y-6">
                  <div className="overflow-hidden border border-gray-200">
                    <img 
                      src={result.annotated_image} 
                      alt="Analysis Result" 
                      className="w-full h-auto grayscale"
                    />
                  </div>

                  <div>
                    <h3 className="text-sm font-medium text-gray-500 uppercase tracking-wider mb-3">Detections Found</h3>
                    {result.detections.length > 0 ? (
                      <div className="grid gap-3">
                        {result.detections.map((det, idx) => (
                          <div 
                            key={idx}
                            className="bg-white p-4 border border-gray-200 flex items-center justify-between"
                          >
                            <span className="font-medium text-black capitalize">
                              {det.class}
                            </span>
                            <span className="text-sm border border-black px-2 py-1 text-black">
                              {(det.confidence * 100).toFixed(1)}%
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="p-4 border border-gray-200 text-gray-500 text-center font-light">
                        No abnormalities detected.
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="h-full min-h-[400px] bg-white border border-gray-200 border-dashed flex flex-col items-center justify-center text-gray-400 p-8 text-center">
                <div className="w-16 h-16 border border-gray-200 rounded-full flex items-center justify-center mb-4">
                  <ImageIcon className="w-6 h-6 opacity-50" />
                </div>
                <h3 className="text-lg font-light text-black mb-2">No Results Yet</h3>
                <p className="max-w-xs text-sm">
                  Upload a scan and click "Analyze Scan" to see the detection results here.
                </p>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}

export default App;

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Calendar, Clock, MapPin, Sparkles, ArrowRight, ArrowLeft, Loader2, Info, Download } from 'lucide-react';
import { getMuhurat, BirthDetails, MuhuratRequest, MuhuratResult } from './services/geminiService';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

export default function App() {
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<MuhuratResult[]>([]);
  const [error, setError] = useState<string | null>(null);
  const resultsRef = useRef<HTMLDivElement>(null);

  const [birthDetails, setBirthDetails] = useState<BirthDetails>({
    date: '',
    time: '',
    place: '',
  });

  const [request, setRequest] = useState<MuhuratRequest>({
    occasion: '',
    startDate: '',
    endDate: '',
  });

  const handleBirthChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setBirthDetails({ ...birthDetails, [e.target.name]: e.target.value });
  };

  const handleRequestChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setRequest({ ...request, [e.target.name]: e.target.value });
  };

  const findMuhurat = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getMuhurat(birthDetails, request);
      setResults(data);
      setStep(3);
    } catch (err) {
      setError("Failed to calculate Muhurat. Please try again.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const nextStep = () => setStep(step + 1);
  const prevStep = () => setStep(step - 1);

  const downloadPDF = async () => {
    if (!resultsRef.current) return;
    setLoading(true);
    try {
      const canvas = await html2canvas(resultsRef.current, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#f5f5f0',
        logging: false,
        onclone: (clonedDoc) => {
          const pdfHeader = clonedDoc.querySelector('.pdf-header');
          if (pdfHeader) {
            (pdfHeader as HTMLElement).style.display = 'block';
          }
          // Force standard colors and disable problematic features to avoid oklab/oklch issues in html2canvas
          const style = clonedDoc.createElement('style');
          style.innerHTML = `
            * { 
              color-scheme: light !important;
              box-shadow: none !important;
              -webkit-filter: none !important;
              filter: none !important;
              --tw-ring-offset-shadow: 0 0 #0000 !important;
              --tw-ring-shadow: 0 0 #0000 !important;
              --tw-shadow: 0 0 #0000 !important;
              --tw-shadow-colored: 0 0 #0000 !important;
              --tw-ring-color: rgba(0,0,0,0) !important;
            }
            .bg-white { background-color: #ffffff !important; }
            .bg-cream { background-color: #f5f5f0 !important; }
            .text-olive { color: #5A5A40 !important; }
            .text-gold { color: #D4AF37 !important; }
            .bg-olive { background-color: #5A5A40 !important; }
            .text-cream { color: #f5f5f0 !important; }
            
            /* Target specific opacity variations with hex/rgba */
            .bg-olive\\/10 { background-color: rgba(90, 90, 64, 0.1) !important; }
            .text-olive\\/70 { color: rgba(90, 90, 64, 0.7) !important; }
            .text-olive\\/60 { color: rgba(90, 90, 64, 0.6) !important; }
            .text-olive\\/80 { color: rgba(90, 90, 64, 0.8) !important; }
            .text-olive\\/40 { color: rgba(90, 90, 64, 0.4) !important; }
            .text-olive\\/20 { color: rgba(90, 90, 64, 0.2) !important; }
            .bg-cream\\/50 { background-color: rgba(245, 245, 240, 0.5) !important; }
            
            /* Borders */
            .border-olive\\/10 { border-color: rgba(90, 90, 64, 0.1) !important; }
            .border-olive\\/5 { border-color: rgba(90, 90, 64, 0.05) !important; }
            .border-gold\\/50 { border-color: rgba(212, 175, 55, 0.5) !important; }
            .border-gold\\/30 { border-color: rgba(212, 175, 55, 0.3) !important; }
            
            /* Ensure icons use olive */
            svg { color: #5A5A40 !important; }
            .text-gold svg { color: #D4AF37 !important; }
          `;
          clonedDoc.head.appendChild(style);
        }
      });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight();
      
      const imgProps = pdf.getImageProperties(imgData);
      const contentHeight = (imgProps.height * pdfWidth) / imgProps.width;
      
      let heightLeft = contentHeight;
      let position = 0;

      // First page
      pdf.addImage(imgData, 'PNG', 0, position, pdfWidth, contentHeight);
      heightLeft -= pdfHeight;

      // Subsequent pages
      while (heightLeft > 0) {
        position = heightLeft - contentHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, position, pdfWidth, contentHeight);
        heightLeft -= pdfHeight;
      }

      pdf.save(`Muhurat_${request.occasion.replace(/\s+/g, '_')}.pdf`);
    } catch (err) {
      console.error("PDF generation failed:", err);
      setError("Failed to generate PDF. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-cream selection:bg-gold/30">
      {/* Header */}
      <header className="pt-12 pb-8 px-6 text-center">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="inline-flex items-center gap-2 mb-4 px-4 py-1.5 rounded-full bg-olive/10 text-olive text-xs font-semibold tracking-widest uppercase"
        >
          <Sparkles className="w-3 h-3" />
          Vedic Astrology
        </motion.div>
        <h1 className="display text-4xl md:text-6xl text-olive font-bold tracking-tight mb-4">
          Muhurat Finder
        </h1>
        <p className="serif text-lg md:text-xl text-olive/70 max-w-2xl mx-auto italic">
          "Find the most auspicious moments for your life's milestones, 
          personalized to your birth chart."
        </p>
      </header>

      <main className="max-w-4xl mx-auto px-6 pb-24">
        <AnimatePresence mode="wait">
          {step === 1 && (
            <motion.div
              key="step1"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="bg-white rounded-[32px] p-8 md:p-12 shadow-xl shadow-olive/5 border border-olive/10"
            >
              <div className="mb-8">
                <h2 className="display text-2xl text-olive mb-2">Birth Details</h2>
                <p className="serif text-olive/60 italic">We use these to align the cosmos with your unique energy.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase tracking-wider text-olive/50 flex items-center gap-2">
                    <Calendar className="w-3 h-3" /> Date of Birth
                  </label>
                  <input
                    type="date"
                    name="date"
                    value={birthDetails.date}
                    onChange={handleBirthChange}
                    className="w-full bg-cream/50 border border-olive/20 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-gold/50 transition-all"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase tracking-wider text-olive/50 flex items-center gap-2">
                    <Clock className="w-3 h-3" /> Time of Birth
                  </label>
                  <input
                    type="time"
                    name="time"
                    value={birthDetails.time}
                    onChange={handleBirthChange}
                    className="w-full bg-cream/50 border border-olive/20 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-gold/50 transition-all"
                  />
                </div>
                <div className="space-y-2 md:col-span-2">
                  <label className="text-xs font-bold uppercase tracking-wider text-olive/50 flex items-center gap-2">
                    <MapPin className="w-3 h-3" /> Place of Birth
                  </label>
                  <input
                    type="text"
                    name="place"
                    placeholder="e.g. Mumbai, India"
                    value={birthDetails.place}
                    onChange={handleBirthChange}
                    className="w-full bg-cream/50 border border-olive/20 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-gold/50 transition-all"
                  />
                </div>
              </div>

              <div className="mt-12 flex justify-end">
                <button
                  onClick={nextStep}
                  disabled={!birthDetails.date || !birthDetails.place}
                  className="olive-button flex items-center gap-2 bg-olive text-cream px-8 py-3 rounded-full font-medium hover:bg-olive/90 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Next <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div
              key="step2"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="bg-white rounded-[32px] p-8 md:p-12 shadow-xl shadow-olive/5 border border-olive/10"
            >
              <div className="mb-8">
                <h2 className="display text-2xl text-olive mb-2">Occasion Details</h2>
                <p className="serif text-olive/60 italic">Tell us what you're planning and when.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-2 md:col-span-2">
                  <label className="text-xs font-bold uppercase tracking-wider text-olive/50 flex items-center gap-2">
                    Occasion
                  </label>
                  <select
                    name="occasion"
                    value={request.occasion}
                    onChange={handleRequestChange}
                    className="w-full bg-cream/50 border border-olive/20 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-gold/50 transition-all"
                  >
                    <option value="">Select an occasion...</option>
                    <option value="Building a House (Griha Pravesh)">Building a House (Griha Pravesh)</option>
                    <option value="Marriage (Vivaha)">Marriage (Vivaha)</option>
                    <option value="Starting School (Vidyarambha)">Starting School (Vidyarambha)</option>
                    <option value="Buying a Vehicle">Buying a Vehicle</option>
                    <option value="Starting a Business">Starting a Business</option>
                    <option value="Important Festival">Important Festival</option>
                    <option value="Other">Other</option>
                  </select>
                  {request.occasion === 'Other' && (
                    <input
                      type="text"
                      name="occasion_other"
                      placeholder="Specify occasion..."
                      className="w-full mt-2 bg-cream/50 border border-olive/20 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-gold/50 transition-all"
                      onChange={(e) => setRequest({ ...request, occasion: e.target.value })}
                    />
                  )}
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase tracking-wider text-olive/50 flex items-center gap-2">
                    Start Date
                  </label>
                  <input
                    type="date"
                    name="startDate"
                    value={request.startDate}
                    onChange={handleRequestChange}
                    className="w-full bg-cream/50 border border-olive/20 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-gold/50 transition-all"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase tracking-wider text-olive/50 flex items-center gap-2">
                    End Date
                  </label>
                  <input
                    type="date"
                    name="endDate"
                    value={request.endDate}
                    onChange={handleRequestChange}
                    className="w-full bg-cream/50 border border-olive/20 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-gold/50 transition-all"
                  />
                </div>
              </div>

              <div className="mt-12 flex justify-between">
                <button
                  onClick={prevStep}
                  className="flex items-center gap-2 text-olive font-medium hover:text-olive/70 transition-all"
                >
                  <ArrowLeft className="w-4 h-4" /> Back
                </button>
                <div className="flex flex-col items-end gap-2">
                  {error && (
                    <p className="text-xs text-red-500 font-medium italic">{error}</p>
                  )}
                  <button
                    onClick={findMuhurat}
                    disabled={loading || !request.occasion || !request.startDate || !request.endDate}
                    className="flex items-center gap-2 bg-olive text-cream px-8 py-3 rounded-full font-medium hover:bg-olive/90 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" /> Calculating...
                      </>
                    ) : (
                      <>
                        Find Best Muhurat <Sparkles className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {step === 3 && (
            <motion.div
              key="step3"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="space-y-8"
            >
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div>
                  <h2 className="display text-3xl text-olive">Auspicious Timings</h2>
                  <p className="serif text-olive/60 italic">Calculated for {request.occasion}</p>
                </div>
                <div className="flex items-center gap-4">
                  <button
                    onClick={downloadPDF}
                    disabled={loading || results.length === 0}
                    className="flex items-center gap-2 text-olive font-medium hover:text-olive/70 transition-all border border-olive/20 px-4 py-2 rounded-full hover:bg-olive/5 disabled:opacity-50"
                  >
                    {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                    Download PDF
                  </button>
                  <button
                    onClick={() => setStep(2)}
                    className="text-olive font-medium hover:underline underline-offset-4 transition-all"
                  >
                    New Search
                  </button>
                </div>
              </div>

              <div ref={resultsRef} className="space-y-8 p-4 -m-4 rounded-[32px]">
                {/* PDF Header (Hidden in UI, visible in PDF capture) */}
                <div className="pdf-header hidden mb-8 text-center border-b border-olive/10 pb-8">
                  <h1 className="display text-4xl text-olive mb-2">Vedic Muhurat Report</h1>
                  <p className="serif text-olive/60 italic">Personalized Auspicious Timings</p>
                  <div className="mt-4 grid grid-cols-2 gap-4 text-left text-xs uppercase tracking-widest text-olive/40 font-bold">
                    <div>Birth: {birthDetails.date} {birthDetails.time}</div>
                    <div>Place: {birthDetails.place}</div>
                  </div>
                </div>

                {results.length > 0 ? (
                  <div className="grid grid-cols-1 gap-6">
                    {results.map((muhurat, idx) => (
                      <motion.div
                        key={idx}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: idx * 0.1 }}
                        className="bg-white rounded-[32px] p-8 border border-olive/10 shadow-lg shadow-olive/5 hover:border-gold/50 transition-all group"
                      >
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-6">
                          <div className="flex items-center gap-4">
                            <div className="w-16 h-16 rounded-2xl bg-cream flex items-center justify-center text-olive font-bold text-2xl border border-olive/5">
                              {idx + 1}
                            </div>
                            <div>
                              <h3 className="display text-xl text-olive">{muhurat.date}</h3>
                              <p className="text-sm font-bold text-gold uppercase tracking-widest">
                                {muhurat.startTime} — {muhurat.endTime}
                              </p>
                            </div>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            <span className="px-3 py-1 rounded-full bg-cream text-olive/70 text-xs font-medium border border-olive/5">
                              Tithi: {muhurat.tithi}
                            </span>
                            <span className="px-3 py-1 rounded-full bg-cream text-olive/70 text-xs font-medium border border-olive/5">
                              Nakshatra: {muhurat.nakshatra}
                            </span>
                            <span className="px-3 py-1 rounded-full bg-cream text-olive/70 text-xs font-medium border border-olive/5">
                              Yoga: {muhurat.yoga}
                            </span>
                          </div>
                        </div>
                        
                        <div className="relative pl-6 border-l-2 border-gold/30">
                          <p className="serif text-olive/80 leading-relaxed italic">
                            {muhurat.reason}
                          </p>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                ) : (
                  <div className="bg-white rounded-[32px] p-12 text-center border border-olive/10">
                    <Info className="w-12 h-12 text-olive/20 mx-auto mb-4" />
                    <p className="serif text-olive/60 italic">No auspicious timings found for this range. Try expanding your search.</p>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Footer */}
      <footer className="py-12 px-6 text-center border-t border-olive/5">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-olive/40">
          Guided by the Stars • Rooted in Tradition
        </p>
      </footer>
    </div>
  );
}

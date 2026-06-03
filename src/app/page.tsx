"use client";

import { useState } from "react";
import { Search, Loader2, MessageCircle, BarChart3, List, Lightbulb, TrendingUp, BookOpen, Briefcase } from "lucide-react";
import {
  PieChart,
  Pie,
  Tooltip,
  ResponsiveContainer,
  Cell,
  Legend
} from "recharts";

interface AnalysisResult {
  summary: string;
  sentiment: {
    positive: number;
    negative: number;
    neutral: number;
  };
  keywords: string[];
  insights: {
    futurePrediction: string[];
    writingInsight: string[];
    applicableItem: string[];
  };
}

export default function Home() {
  const [videoUrl, setVideoUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<AnalysisResult | null>(null);

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!videoUrl) return;

    setLoading(true);
    setError("");
    setResult(null);

    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ videoUrl }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "분석 중 오류가 발생했습니다.");
      }

      setResult(data.data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const sentimentData = result
    ? [
        { name: "긍정", value: result.sentiment.positive, color: "#4ade80" },
        { name: "부정", value: result.sentiment.negative, color: "#f87171" },
        { name: "중립", value: result.sentiment.neutral, color: "#94a3b8" },
      ]
    : [];

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900 font-sans p-6 md:p-12">
      <div className="max-w-4xl mx-auto space-y-8">
        <header className="text-center space-y-4">
          <div className="inline-flex items-center justify-center p-3 bg-blue-100 rounded-full mb-4">
            <MessageCircle className="w-8 h-8 text-blue-600" />
          </div>
          <h1 className="text-3xl md:text-4xl font-extrabold text-slate-800">
            유튜브 댓글 AI 분석기
          </h1>
          <p className="text-slate-500 max-w-lg mx-auto">
            유튜브 영상의 링크를 입력하시면 AI가 해당 영상 댓글의 분위기, 핵심키워드와 인사이트를 추출해 한눈에 보여줍니다.
          </p>
        </header>

        <section className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
          <form onSubmit={handleAnalyze} className="relative flex items-center">
            <input
              type="text"
              placeholder="유튜브 영상 URL을 입력하세요"
              className="w-full pl-4 pr-32 py-4 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
              value={videoUrl}
              onChange={(e) => setVideoUrl(e.target.value)}
              disabled={loading}
            />
            <button
              type="submit"
              disabled={loading || !videoUrl}
              className="absolute right-2 top-2 bottom-2 px-6 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg disabled:bg-blue-300 flex items-center gap-2"
            >
              {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <><Search className="w-5 h-5" /> 분석</>}
            </button>
          </form>
          {error && <p className="text-red-500 mt-4 text-sm">{error}</p>}
        </section>

        {result && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <section className="col-span-1 md:col-span-2 bg-white p-6 md:p-8 rounded-2xl shadow-sm border border-slate-100">
              <h2 className="text-xl font-bold text-slate-800 mb-4 flex items-center gap-2">
                <List className="w-5 h-5 text-blue-500" /> 종합 요약
              </h2>
              <p className="text-slate-700 leading-relaxed text-lg">{result.summary}</p>
            </section>

            <section className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
              <h2 className="text-xl font-bold text-slate-800 mb-6 flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-blue-500" /> 분위기 분석
              </h2>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={sentimentData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={5}
                      dataKey="value"
                    >
                      {sentimentData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip 
                      contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                      itemStyle={{ color: '#1e293b', fontWeight: 500 }}
                    />
                    <Legend verticalAlign="bottom" height={36} iconType="circle" />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </section>

            <section className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
              <h2 className="text-xl font-bold text-slate-800 mb-6 flex items-center gap-2">
                <MessageCircle className="w-5 h-5 text-blue-500" /> 핵심 키워드
              </h2>
              <div className="flex flex-wrap gap-3">
                {result.keywords.map((kw, i) => (
                  <div key={i} className="px-5 py-3 rounded-2xl bg-blue-50 text-blue-700 font-semibold border border-blue-100 shadow-sm relative">
                    <span className="mr-2 text-blue-400 font-bold">{i + 1}.</span>
                    {kw}
                  </div>
                ))}
              </div>
            </section>

            <section className="col-span-1 md:col-span-2 bg-white p-6 md:p-8 rounded-2xl shadow-sm border border-slate-100">
              <h2 className="text-xl font-bold text-slate-800 mb-6 flex items-center gap-2">
                <Lightbulb className="w-5 h-5 text-amber-500" /> 인사이트 도출
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* 미래 예측 */}
                <div className="p-6 bg-slate-50 rounded-2xl border border-slate-200 hover:shadow-md transition-shadow duration-200">
                  <div className="flex items-center gap-3 mb-4 border-b border-slate-200 pb-3">
                    <div className="p-2 bg-indigo-100 text-indigo-600 rounded-lg">
                      <TrendingUp className="w-5 h-5" />
                    </div>
                    <h3 className="font-bold text-slate-800 text-lg">미래 예측</h3>
                  </div>
                  <ul className="space-y-3">
                    {Array.isArray(result.insights.futurePrediction) ? (
                      result.insights.futurePrediction.map((text, idx) => (
                        <li key={idx} className="flex items-start gap-2 text-slate-600 leading-relaxed">
                          <span className="text-indigo-400 mt-1 font-bold flex-shrink-0">•</span>
                          <span>{text}</span>
                        </li>
                      ))
                    ) : (
                      <li className="text-slate-600 leading-relaxed">{result.insights.futurePrediction}</li>
                    )}
                  </ul>
                </div>
                
                {/* 글감 인사이트 */}
                <div className="p-6 bg-slate-50 rounded-2xl border border-slate-200 hover:shadow-md transition-shadow duration-200">
                  <div className="flex items-center gap-3 mb-4 border-b border-slate-200 pb-3">
                    <div className="p-2 bg-emerald-100 text-emerald-600 rounded-lg">
                      <BookOpen className="w-5 h-5" />
                    </div>
                    <h3 className="font-bold text-slate-800 text-lg">글감 인사이트</h3>
                  </div>
                  <ul className="space-y-3">
                    {Array.isArray(result.insights.writingInsight) ? (
                      result.insights.writingInsight.map((text, idx) => (
                        <li key={idx} className="flex items-start gap-2 text-slate-600 leading-relaxed">
                          <span className="text-emerald-400 mt-1 font-bold flex-shrink-0">•</span>
                          <span>{text}</span>
                        </li>
                      ))
                    ) : (
                      <li className="text-slate-600 leading-relaxed">{result.insights.writingInsight}</li>
                    )}
                  </ul>
                </div>

                {/* 적용 가능 아이템 */}
                <div className="p-6 bg-slate-50 rounded-2xl border border-slate-200 hover:shadow-md transition-shadow duration-200">
                  <div className="flex items-center gap-3 mb-4 border-b border-slate-200 pb-3">
                    <div className="p-2 bg-rose-100 text-rose-600 rounded-lg">
                      <Briefcase className="w-5 h-5" />
                    </div>
                    <h3 className="font-bold text-slate-800 text-lg">적용 가능 아이템</h3>
                  </div>
                  <ul className="space-y-3">
                    {Array.isArray(result.insights.applicableItem) ? (
                      result.insights.applicableItem.map((text, idx) => (
                        <li key={idx} className="flex items-start gap-2 text-slate-600 leading-relaxed">
                          <span className="text-rose-400 mt-1 font-bold flex-shrink-0">•</span>
                          <span>{text}</span>
                        </li>
                      ))
                    ) : (
                      <li className="text-slate-600 leading-relaxed">{result.insights.applicableItem}</li>
                    )}
                  </ul>
                </div>
              </div>
            </section>
          </div>
        )}
      </div>
    </main>
  );
}
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { api } from "../api/client";
import type { Domain } from "../types";

const DOMAIN_COLORS: Record<string, string> = {
  number: "border-blue-400 bg-blue-50",
  algebra: "border-purple-400 bg-purple-50",
  ratio: "border-yellow-400 bg-yellow-50",
  geometry: "border-green-400 bg-green-50",
  probability: "border-red-400 bg-red-50",
};

const DOMAIN_HEADER_COLORS: Record<string, string> = {
  number: "bg-blue-500",
  algebra: "bg-purple-500",
  ratio: "bg-yellow-500",
  geometry: "bg-green-500",
  probability: "bg-red-500",
};

export function CurriculumMapPage() {
  const { data: domains, isLoading } = useQuery({
    queryKey: ["domains"],
    queryFn: () => api.get<Domain[]>("/curriculum/domains"),
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">Loading curriculum...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Year 10 GCSE Maths</h1>
        <p className="text-gray-600 mt-1">
          Choose a topic to start practising. Master each topic to unlock more!
        </p>
      </div>

      <div className="space-y-8">
        {domains?.map((domain) => (
          <div key={domain.id}>
            <div
              className={`inline-block px-4 py-1.5 rounded-t-lg text-white font-semibold text-sm ${
                DOMAIN_HEADER_COLORS[domain.slug] ?? "bg-gray-500"
              }`}
            >
              {domain.name}
            </div>
            <div
              className={`border-2 rounded-b-lg rounded-tr-lg p-4 ${
                DOMAIN_COLORS[domain.slug] ?? "border-gray-300 bg-gray-50"
              }`}
            >
              {domain.description && (
                <p className="text-sm text-gray-600 mb-3">{domain.description}</p>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {domain.topics.map((topic) => (
                  <Link
                    key={topic.id}
                    to={`/learn/${domain.slug}/${topic.slug}`}
                    className="bg-white rounded-lg p-4 shadow-sm hover:shadow-md transition-all hover:-translate-y-0.5 border border-gray-100"
                  >
                    <div className="flex items-start justify-between">
                      <h3 className="font-medium text-gray-800 text-sm">
                        {topic.name}
                      </h3>
                      {topic.tier === "higher" && (
                        <span className="text-[10px] font-bold bg-purple-100 text-purple-700 px-1.5 py-0.5 rounded uppercase shrink-0 ml-2">
                          H
                        </span>
                      )}
                    </div>
                    {topic.description && (
                      <p className="text-xs text-gray-500 mt-1 line-clamp-2">
                        {topic.description}
                      </p>
                    )}
                    <div className="mt-2 flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <span
                          key={star}
                          className="text-xs text-gray-300"
                        >
                          ★
                        </span>
                      ))}
                      <span className="text-xs text-gray-400 ml-1">
                        {topic.subtopics.length} subtopics
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

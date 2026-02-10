import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { api } from "../../api/client";
import type { User } from "../../types";

interface CreateStudentForm {
  username: string;
  display_name: string;
  password: string;
  tier: string;
}

export function ManageStudents() {
  const queryClient = useQueryClient();
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState<CreateStudentForm>({
    username: "",
    display_name: "",
    password: "",
    tier: "foundation",
  });
  const [error, setError] = useState("");

  const { data: students, isLoading } = useQuery({
    queryKey: ["admin-students"],
    queryFn: () => api.get<User[]>("/admin/students"),
  });

  const createMutation = useMutation({
    mutationFn: (data: CreateStudentForm) =>
      api.post<User>("/admin/students", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-students"] });
      setShowCreate(false);
      setForm({ username: "", display_name: "", password: "", tier: "foundation" });
      setError("");
    },
    onError: (err: Error) => setError(err.message),
  });

  const resetPasswordMutation = useMutation({
    mutationFn: (id: string) =>
      api.post<{ temporary_password: string }>(
        `/admin/students/${id}/reset-password`,
      ),
    onSuccess: (data) => {
      alert(`Password reset. Temporary password: ${data.temporary_password}`);
    },
  });

  const toggleActiveMutation = useMutation({
    mutationFn: ({ id, is_active }: { id: string; is_active: boolean }) =>
      api.put(`/admin/students/${id}`, { is_active }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-students"] });
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Manage Students</h1>
        <button
          onClick={() => setShowCreate(!showCreate)}
          className="px-4 py-2 bg-primary text-white rounded-lg text-sm font-medium hover:bg-primary-dark"
        >
          {showCreate ? "Cancel" : "+ Add Student"}
        </button>
      </div>

      {/* Create form */}
      {showCreate && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createMutation.mutate(form);
          }}
          className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 space-y-4"
        >
          <h2 className="font-semibold text-gray-800">Create Student Account</h2>

          {error && (
            <div className="bg-red-50 text-red-700 px-3 py-2 rounded text-sm">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-gray-600 mb-1">Username</label>
              <input
                type="text"
                value={form.username}
                onChange={(e) => setForm({ ...form, username: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                required
              />
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">
                Display Name
              </label>
              <input
                type="text"
                value={form.display_name}
                onChange={(e) =>
                  setForm({ ...form, display_name: e.target.value })
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                required
              />
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">Password</label>
              <input
                type="text"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                required
              />
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">Tier</label>
              <select
                value={form.tier}
                onChange={(e) => setForm({ ...form, tier: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
              >
                <option value="foundation">Foundation</option>
                <option value="higher">Higher</option>
              </select>
            </div>
          </div>

          <button
            type="submit"
            disabled={createMutation.isPending}
            className="px-6 py-2 bg-primary text-white rounded-lg font-medium hover:bg-primary-dark disabled:opacity-50"
          >
            {createMutation.isPending ? "Creating..." : "Create Student"}
          </button>
        </form>
      )}

      {/* Students list */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        {isLoading ? (
          <div className="p-8 text-center text-gray-500">Loading students...</div>
        ) : students?.length === 0 ? (
          <div className="p-8 text-center text-gray-500">
            No students yet. Click &quot;Add Student&quot; to create one.
          </div>
        ) : (
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500 uppercase">
                  Student
                </th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500 uppercase">
                  Tier
                </th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500 uppercase">
                  Level / XP
                </th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500 uppercase">
                  Status
                </th>
                <th className="text-right px-5 py-3 text-xs font-semibold text-gray-500 uppercase">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {students?.map((student) => (
                <tr key={student.id} className="hover:bg-gray-50">
                  <td className="px-5 py-3">
                    <p className="text-sm font-medium text-gray-800">
                      {student.display_name}
                    </p>
                    <p className="text-xs text-gray-500">@{student.username}</p>
                  </td>
                  <td className="px-5 py-3">
                    <span
                      className={`text-xs font-medium px-2 py-0.5 rounded ${
                        student.tier === "higher"
                          ? "bg-purple-100 text-purple-700"
                          : "bg-blue-100 text-blue-700"
                      }`}
                    >
                      {student.tier === "higher" ? "Higher" : "Foundation"}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-sm text-gray-700">
                    Lv.{student.level} ({student.total_xp.toLocaleString()} XP)
                  </td>
                  <td className="px-5 py-3">
                    <span
                      className={`text-xs font-medium px-2 py-0.5 rounded ${
                        student.is_active
                          ? "bg-green-100 text-green-700"
                          : "bg-red-100 text-red-700"
                      }`}
                    >
                      {student.is_active ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-right space-x-2">
                    <button
                      onClick={() =>
                        resetPasswordMutation.mutate(student.id)
                      }
                      className="text-xs text-gray-500 hover:text-gray-700"
                    >
                      Reset PW
                    </button>
                    <button
                      onClick={() =>
                        toggleActiveMutation.mutate({
                          id: student.id,
                          is_active: !student.is_active,
                        })
                      }
                      className="text-xs text-gray-500 hover:text-gray-700"
                    >
                      {student.is_active ? "Deactivate" : "Activate"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

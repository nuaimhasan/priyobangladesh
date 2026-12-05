import { useState } from "react";
import { AiOutlineDelete } from "react-icons/ai";
import { FiEdit3 } from "react-icons/fi";
import toast from "react-hot-toast";
import BreadCrumb from "../../../Components/UI/BreadCrumb";
import Spinner from "../../../Components/Spinner/Spinner";
import {
  useCreateShortMutation,
  useDeleteShortMutation,
  useGetShortsQuery,
  useUpdateShortMutation,
} from "../../../redux/shorts/shortsApi";

export default function Shorts() {
  const { data, isLoading, isError, error: loadError } = useGetShortsQuery();
  const shorts = data?.data || [];
  const [createShort, { isLoading: isCreating }] = useCreateShortMutation();
  const [updateShort, { isLoading: isUpdating }] = useUpdateShortMutation();
  const [deleteShort] = useDeleteShortMutation();
  const [editingId, setEditingId] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [title, setTitle] = useState("");
  const [error, setError] = useState("");
  const isSaving = isCreating || isUpdating;

  const resetForm = () => {
    setEditingId("");
    setVideoUrl("");
    setTitle("");
    setError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!videoUrl.trim()) {
      setError("YouTube Shorts URL or video ID is required.");
      return;
    }

    setError("");
    const payload = { videoUrl: videoUrl.trim(), title: title.trim() };
    try {
      if (editingId) {
        const result = await updateShort({ id: editingId, ...payload }).unwrap();
        toast.success(result.message);
      } else {
        const result = await createShort(payload).unwrap();
        toast.success(result.message);
      }
      resetForm();
    } catch (requestError) {
      toast.error(
        requestError?.data?.message ||
          requestError?.data?.error ||
          "Could not save this Short. Please try again."
      );
    }
  };

  const handleEdit = (short) => {
    setEditingId(short._id);
    setVideoUrl(short.videoId);
    setTitle(short.title || "");
    setError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this Short?")) return;

    try {
      const result = await deleteShort(id).unwrap();
      toast.success(result.message);
      if (editingId === id) resetForm();
    } catch (requestError) {
      toast.error(
        requestError?.data?.message || "Could not delete this Short."
      );
    }
  };

  if (isLoading) return <Spinner />;

  return (
    <div>
      <div className="lg:hidden block">
        <BreadCrumb maxSegmentsToShow={3} />
      </div>

      <div className="rounded-md bg-white p-5 shadow-lg">
        <h1 className="text-xl font-semibold">
          {editingId ? "Edit Short" : "Add YouTube Short"}
        </h1>
        <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-3">
          <div className="flex flex-col gap-1">
            <label htmlFor="short-video-url">
              YouTube Shorts URL or video ID{" "}
              <span className="text-red-600">*</span>
            </label>
            <input
              id="short-video-url"
              type="text"
              value={videoUrl}
              onChange={(event) => {
                setVideoUrl(event.target.value);
                if (event.target.value.trim()) setError("");
              }}
              required
              aria-invalid={Boolean(error)}
              placeholder="https://youtube.com/shorts/XXXXXXXXXXX"
              className={`rounded-md border px-3 py-2 focus:outline-none focus:border-primary ${
                error ? "border-red-500" : "border-gray-300"
              }`}
            />
            {error && <p className="text-sm text-red-600">{error}</p>}
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="short-title">Title (Optional)</label>
            <input
              id="short-title"
              type="text"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Short title"
              className="rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:border-primary"
            />
          </div>
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={isSaving}
              className="rounded-md bg-primary px-4 py-2 text-white disabled:opacity-60"
            >
              {isSaving ? "Saving..." : editingId ? "Update Short" : "Add Short"}
            </button>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="rounded-md bg-gray-500 px-4 py-2 text-white"
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>

      <div className="mt-4 overflow-x-auto rounded-md bg-white shadow-lg">
        <table className="min-w-full divide-y divide-gray-200 dashboard_table">
          <thead>
            <tr>
              <th>SL</th>
              <th>Preview</th>
              <th>Video ID</th>
              <th>Title</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {isError ? (
              <tr>
                <td colSpan="5" className="p-4 text-center text-red-600">
                  {loadError?.data?.message || "Could not load Shorts."}
                </td>
              </tr>
            ) : shorts.length ? (
              shorts.map((short, index) => (
                <tr key={short._id}>
                  <td>{index + 1}</td>
                  <td>
                    <img
                      src={`https://img.youtube.com/vi/${short.videoId}/default.jpg`}
                      alt=""
                      className="h-16 w-12 rounded object-cover"
                    />
                  </td>
                  <td>{short.videoId}</td>
                  <td>{short.title || "-"}</td>
                  <td>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => handleEdit(short)}
                        aria-label="Edit Short"
                        className="text-lg hover:text-primary"
                      >
                        <FiEdit3 />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(short._id)}
                        aria-label="Delete Short"
                        className="text-lg hover:text-primary"
                      >
                        <AiOutlineDelete />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="5" className="p-4 text-center text-gray-500">
                  No Shorts have been added yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

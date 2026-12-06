import { useParams } from "react-router-dom";
import ViewNews from "../../../Components/Dashboard/ViewNews";
import BreadCrumb from "../../../Components/UI/BreadCrumb";
import {
  useGetNewsByIdQuery,
  useUpdateStatusMutation,
} from "../../../redux/news/newsApi";
import Spinner from "../../../Components/Spinner/Spinner";
import toast from "react-hot-toast";

export default function AdminViewNews() {
  const { id } = useParams();
  const { data, isLoading } = useGetNewsByIdQuery(id);
  const [updateStatus, { isLoading: statusLoading }] =
    useUpdateStatusMutation();

  if (isLoading) return <Spinner />;

  const news = data?.data;

  const handleStatusChange = async () => {
    const confirmed = window.confirm(
      "Are you sure you want to change the status of this news?"
    );
    if (!confirmed) return;

    const result = await updateStatus(id);
    if (result?.data?.success) {
      toast.success(result.data.message || "Status updated");
    } else {
      toast.error(
        result?.error?.data?.message ||
          result?.data?.message ||
          "Failed to update status"
      );
    }
  };

  return (
    <div>
      <div className="lg:hidden block">
        <BreadCrumb maxSegmentsToShow={3} />
      </div>

      <ViewNews
        news={news}
        onStatusChange={handleStatusChange}
        statusLoading={statusLoading}
      />
    </div>
  );
}

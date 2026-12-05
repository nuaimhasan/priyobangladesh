import { useGetAllNewsQuery } from "../../../redux/news/newsApi";
import Spinner from "../../Spinner/Spinner";
import BigNewsCard from "../../UI/Cards/BigNewsCard";
import SecondaryNewsCard from "../../UI/Cards/SecondaryNewsCard";
import SectionHeader from "../../UI/SectionHeader";

export default function NewsSection({
  category,
  homeRightAd,
  bigNewsCount = 2,
}) {
  const query = {};
  query["category"] = category?.slug;
  query["status"] = "active";
  const { data, isLoading, isError, error } = useGetAllNewsQuery({
    ...query,
  });
  const newses = data?.data;

  let content = null;
  if (isLoading) {
    content = <Spinner />;
  }
  if (!isLoading && isError) {
    content = <p>{error.error}</p>;
  }
  if (!isLoading && !isError && newses?.length > 0) {
    content = (
      <section>
        <div className="grid gap-4 md:grid-cols-3">
          <div className="grid gap-4 sm:grid-cols-2 md:col-span-2">
            {newses.slice(0, bigNewsCount).map((news) => (
              <BigNewsCard key={news?._id} news={news} />
            ))}
          </div>
          <div className="flex h-auto flex-col gap-3">
            {homeRightAd && (
              <a
                href={homeRightAd.link}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Advertisement"
                className="block aspect-square w-full overflow-hidden"
              >
                <img
                  src={`${import.meta.env.VITE_BACKEND_URL}/advertise/${homeRightAd.image}`}
                  alt="Advertisement"
                  className="h-full w-full object-cover"
                />
              </a>
            )}
            {newses?.slice(bigNewsCount, bigNewsCount + 4)?.map((news) => (
              <SecondaryNewsCard key={news?._id} news={news} />
            ))}
          </div>
        </div>
      </section>
    );
  }

  if (newses?.length > 0) {
    return (
      <div className="pb-6">
        <div className="container">
          <SectionHeader title={category?.category} />

          {content}
        </div>
      </div>
    );
  }
}

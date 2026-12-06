import { Link } from "react-router-dom";
import { Swiper, SwiperSlide } from "swiper/react";
import "swiper/css";
import { Autoplay } from "swiper/modules";
import {
  useGetAllNewsQuery,
  useGetFeaturedNewsQuery,
} from "../../redux/news/newsApi";

export default function LatestNews() {
  const { data: featuredData, isLoading: featuredLoading } =
    useGetFeaturedNewsQuery();
  const excludeIds = (featuredData?.data || [])
    .map((news) => news._id)
    .join(",");
  const { data, isLoading: newsLoading } = useGetAllNewsQuery(
    { limit: 5, status: "active", excludeIds },
    { skip: featuredLoading }
  );
  const isLoading = featuredLoading || newsLoading;
  const newses = data?.data;

  let content = null;
  if (isLoading) {
    content = (
      <div>
        <div className="animate-pulse">
          <div className="bg-base-100 h-[320px] rounded"></div>
        </div>
      </div>
    );
  }

  if (!isLoading && data?.data?.length > 0) {
    content = (
      <div className="rounded-md relative">
        <Swiper
          spaceBetween={30}
          centeredSlides={true}
          loop={true}
          // autoplay={{
          //   delay: 3500,
          //   disableOnInteraction: false,
          // }}
          modules={[Autoplay]}
          className="w-full h-60 sm:h-[332px]"
        >
          {newses?.map((news) => (
            <SwiperSlide key={news._id}>
              <Link to={`/news/details/${news.slug}`}>
                <div className="relative w-full h-full">
                  {news?.image ? (
                    <img
                      src={`${import.meta.env.VITE_BACKEND_URL}/news/${news.image}`}
                      alt="news"
                      className="w-full h-full rounded-md object-cover"
                      loading="lazy"
                    />
                  ) : (
                    <div className="w-full h-full rounded-md bg-base-200" />
                  )}
                  <div className="bg-[#0000002d] rounded w-full h-full absolute top-0 left-0 text-white flex flex-col justify-end px-4 pb-2">
                    <span className="w-max bg-primary text-white px-3 py-1 rounded-md text-xs">
                      {news?.category?.category?.toUpperCase() || "News"}
                    </span>
                    <h1 className="text-lg text-white font-medium my-1">
                      {news?.title?.length > 50
                        ? news?.title?.substring(0, 50) + "..."
                        : news?.title}
                    </h1>
                  </div>
                </div>
              </Link>
            </SwiperSlide>
          ))}
        </Swiper>
      </div>
    );
  }

  return <div className="latest_news">{content}</div>;
}

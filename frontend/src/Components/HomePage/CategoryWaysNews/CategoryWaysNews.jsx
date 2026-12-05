import { Fragment } from "react";
import { useGetAllCategoryQuery } from "../../../redux/category/categoryApi";
import Spinner from "../../Spinner/Spinner";
import ShortsSlider from "../ShortsSlider";
import NewsSection from "./NewsSection";

export default function CategoryWaysNews({ homeRightAd }) {
  const { data, isLoading, isError, error } = useGetAllCategoryQuery();
  const categories = data?.data;

  let content = null;

  if (isLoading) {
    content = <Spinner />;
  }
  if (!isLoading && isError) {
    content = <p>{error.error || "something went wrong"}</p>;
  }
  if (!isLoading && !isError && categories?.length > 0) {
    const shortsAfterIndex = Math.ceil(categories.length / 2) - 1;
    content = categories.map((category, index) => (
      <Fragment key={category?._id}>
        <NewsSection
          category={category}
          homeRightAd={index === 0 ? homeRightAd : undefined}
          bigNewsCount={index === 0 ? 4 : 2}
        />
        {index === shortsAfterIndex && <ShortsSlider />}
      </Fragment>
    ));
  }

  return <>{content}</>;
}

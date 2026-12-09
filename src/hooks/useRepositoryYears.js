import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { getTotalCommits } from "../containers/dashboard/apiUtils";
import { addCreatedDate } from "../containers/dashboard/reducer";

export const useRepositoryYears = () => {
  const dispatch = useDispatch();
  const repoUrl = useSelector((state) => state.loginReducer.repoUrl);
  const createdYear = useSelector((state) => state.commitReducer.createdYear);

  useEffect(() => {
    if (!repoUrl || createdYear) return;

    let active = true;
    getTotalCommits(repoUrl)
      .then((data) => { if (active) dispatch(addCreatedDate({ data: data.createdYear })); })
      .catch(() => {
        // Current-year analytics can still load if the oldest commit is unavailable.
      });
    return () => { active = false; };
  }, [createdYear, dispatch, repoUrl]);

  const currentYear = new Date().getUTCFullYear();
  const firstYear = (createdYear && new Date(createdYear).getUTCFullYear()) || currentYear;
  return { years: Array.from({ length: currentYear - firstYear + 1 }, (_, index) => currentYear - index) };
};

import Link from "next/link";
import { BrandMark } from "@/components/ui/BrandMark";



interface BreadcrumbProps {

  title: string;

  items?: { label: string; href?: string }[];

}



export function Breadcrumb({

  title,

  items = [{ label: "Home", href: "/" }],

}: BreadcrumbProps) {

  return (

    <section className="bradcrumb-section">

      <div className="bradcrumb-ribbon">

        <div className="container">

          <div className="row breadcrumb-content align-items-center">

            <div className="col-5">

              <h2 className="title">{title}</h2>

            </div>

            <div className="col-2 position-relative">

              <div className="breadcrumb-space">

                <div className="breadcrumb-logo">

                  <BrandMark />

                </div>

              </div>

            </div>

            <div className="col-5">

              <ul className="breadcrumb-list">

                {items.map((item, i) => (

                  <li key={i} className="breadcrumb-item">

                    {item.href ? <Link href={item.href}>{item.label}</Link> : item.label}

                  </li>

                ))}

                <li className="breadcrumb-item active">{title}</li>

              </ul>

            </div>

          </div>

        </div>

      </div>

    </section>

  );

}


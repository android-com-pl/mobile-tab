import Component, { ComponentAttrs } from 'flarum/common/Component';
import { Children, Vnode, VnodeDOM } from 'mithril';
import type Sortable from 'sortablejs';
export default class MobileTabEditor extends Component {
    private status;
    protected sortableAvailableItems: Sortable;
    protected sortableVariants?: Sortable;
    /**
     * Sortablejs directly manipulates the DOM, which can confuse Mithril's diffing.
     * Changing this key forces a full re-render of the list, ensuring a clean sync.
     */
    protected forcedRefreshKey: number;
    oninit(vnode: Vnode<ComponentAttrs, this>): void;
    load(): Promise<void>;
    view(): JSX.Element;
    availableItemsContent(): Children;
    variantsContent(): Children;
    createVariant(): Promise<void>;
    availableItems(): import("flarum/common/utils/ItemList").default<import("../../common/types").MobileTabItemDefinition>;
    refreshLists(): void;
    createAvailableItemsSortable(vnode: VnodeDOM): Promise<void>;
    createVariantsSortable(vnode: VnodeDOM): Promise<void>;
}
